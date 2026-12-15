// Gọi Gemma 4 trên Cloudflare Workers AI (API kiểu OpenAI). Chỉ chạy ở server, dự phòng cuối sau Gemini và Groq.
// Khoá CLOUDFLARE_API_TOKEN nằm trong .env, không bao giờ gửi xuống trình duyệt và không ghi ra log.
import { logError } from './security.js';
import { LANGUAGE_RULE, stripHan } from './groq.js';

// Bình thường mất 6 đến 16 giây, nhưng đôi khi yêu cầu kẹt trong hàng đợi gần một phút trong khi yêu cầu mới lại
// chạy ngay: bỏ yêu cầu bị kẹt và gửi lại một lần.
const TIMEOUT = 20_000, ATTEMPTS = 2;
// Gói miễn phí: 10.000 neuron mỗi ngày (reset 0 giờ UTC), một ảnh tốn khoảng 50 đến 60.
const MAX_TOKENS = 1_500;

// parts: [{ text }] hoặc [{ image: { mediaType, data(base64) } }], giống lib/gemini.js
export function createCloudflare({ accountId, apiToken, model }) {
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/v1/chat/completions`;

  async function attempt(payload) {
    let res, body;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: { authorization: `Bearer ${apiToken}`, 'content-type': 'application/json' },
        body: payload,
        signal: AbortSignal.timeout(TIMEOUT),
      });
      body = await res.text();
    } catch (err) {
      logError('Cloudflare request failed:', err?.name || 'error');
      const timedOut = err?.name === 'TimeoutError';
      throw { code: timedOut ? 'ai_busy' : 'upstream_error', retry: timedOut };
    }
    if (!res.ok) {
      logError('Cloudflare ' + res.status + ' (' + model + '):', body.slice(0, 300));
      throw { code: [429, 503].includes(res.status) ? 'ai_busy' : 'upstream_error' };
    }
    try {
      const { message } = JSON.parse(body).choices[0];
      const text = message.tool_calls?.[0]?.function?.arguments ?? message.content;
      // Đôi khi model trả JSON trong khối ```json thay vì gọi tool: chỉ lấy phần từ { đầu đến } cuối.
      return stripHan(JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)));
    } catch { logError('Cloudflare: JSON parse failed (' + model + ')'); throw { code: 'invalid_json', retry: true }; }
  }

  return async function askCloudflare({ parts, tool }) {
    const content = parts.map((p) => (p.image
      ? { type: 'image_url', image_url: { url: `data:${p.image.mediaType};base64,${p.image.data}` } }
      : { type: 'text', text: p.text }));
    // Gửi schema dưới dạng tool, không dùng response_format: với json_schema Gemma 4 thường lặp khoảng trắng đến hết
    // token, với json_object đôi khi bọc kết quả trong một object khác.
    const payload = JSON.stringify({
      model, max_completion_tokens: MAX_TOKENS, temperature: 0.2,
      chat_template_kwargs: { enable_thinking: false },
      messages: [{ role: 'system', content: LANGUAGE_RULE }, { role: 'user', content }],
      tools: [{ type: 'function', function: { name: tool.name, description: tool.description, parameters: tool.input_schema } }],
      tool_choice: { type: 'function', function: { name: tool.name } },
    });
    for (let i = 1; ; i++) {
      try { return await attempt(payload); }
      catch (err) { if (!err.retry || i >= ATTEMPTS) throw { code: err.code }; }
    }
  };
}
