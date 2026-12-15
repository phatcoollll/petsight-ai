// Gọi Groq (API kiểu OpenAI) và ép kết quả theo JSON schema. Chỉ chạy ở server, chỉ dùng làm dự phòng cho Gemini.
// Khoá GROQ_API_KEY nằm trong .env, không bao giờ gửi xuống trình duyệt và không ghi ra log.
import { logError } from './security.js';

const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const TIMEOUT = 20_000;
// Gói miễn phí, model xem ảnh: 8.000 token mỗi phút (một ảnh kèm thư viện bệnh đã hơn 5.000) và 1.000 token trả lời
// mỗi phút, tức khoảng một ảnh mỗi phút. Yêu cầu không có ảnh dùng model chữ riêng, có giới hạn tính riêng.
const MAX_TOKENS = { vision: 1_000, text: 3_000 };

// Model này đôi khi chen chữ Hán vào câu tiếng Việt (ví dụ "vuốt梳"): nhắc trước, rồi xóa nếu vẫn còn.
export const LANGUAGE_RULE = 'Viết hoàn toàn bằng tiếng Việt tự nhiên, đúng chính tả. Không dùng chữ Hán hay ngôn ngữ khác. Chỉ mô tả những gì có trong dữ liệu được gửi. Viết đủ số câu mà từng trường yêu cầu.';
export const stripHan = (v) => {
  if (typeof v === 'string') return v.replace(/\p{Script=Han}+/gu, ' ').replace(/ +([,.;:!?])/g, '$1').replace(/ {2,}/g, ' ').trim();
  if (Array.isArray(v)) return v.map(stripHan);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, stripHan(x)]));
  return v;
};

// parts: [{ text }] hoặc [{ image: { mediaType, data(base64) } }], giống lib/gemini.js
export function createGroq({ apiKey, visionModel, textModel }) {
  return async function askGroq({ parts, tool }) {
    const kind = parts.some((p) => p.image) ? 'vision' : 'text';
    const model = kind === 'vision' ? visionModel : textModel;
    const content = parts.map((p) => (p.image
      ? { type: 'image_url', image_url: { url: `data:${p.image.mediaType};base64,${p.image.data}` } }
      : { type: 'text', text: p.text }));
    let res, body;
    try {
      res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          model, max_completion_tokens: MAX_TOKENS[kind], temperature: 0.2,
          reasoning_effort: model.startsWith('openai/gpt-oss') ? 'low' : 'none', // gpt-oss không cho tắt hẳn
          messages: [{ role: 'system', content: LANGUAGE_RULE }, { role: 'user', content }],
          response_format: { type: 'json_schema', json_schema: { name: tool.name, strict: false, schema: tool.input_schema } },
        }),
        signal: AbortSignal.timeout(TIMEOUT),
      });
      body = await res.text();
    } catch (err) {
      logError('Groq request failed:', err?.name || 'error');
      throw { code: err?.name === 'TimeoutError' ? 'ai_busy' : 'upstream_error' };
    }
    if (!res.ok) {
      logError('Groq ' + res.status + ' (' + model + '):', body.slice(0, 300));
      // 413: yêu cầu vượt giới hạn token mỗi phút của gói miễn phí.
      throw { code: [413, 429, 498, 503].includes(res.status) ? 'ai_busy' : 'upstream_error' };
    }
    try { return stripHan(JSON.parse(JSON.parse(body).choices[0].message.content)); }
    catch { logError('Groq: JSON parse failed (' + model + ')'); throw { code: 'invalid_json' }; }
  };
}
