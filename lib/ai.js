// Chọn nhà cung cấp AI: Gemini là chính (GEMINI_API_KEY). Khi mọi model Gemini đều lỗi hoặc hết lượt thì lần lượt thử
// Groq (GROQ_API_KEY) rồi Cloudflare (CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN), đều không bắt buộc.
// Claude chỉ dùng khi không có khoá Gemini.
// Tất cả đều nhận cùng một "tool" { name, input_schema } và trả về object đã khớp schema.
import { createGemini } from './gemini.js';
import { createGroq } from './groq.js';
import { createCloudflare } from './cloudflare.js';
import { logError } from './security.js';

function createClaude({ apiKey, model }) {
  return async function askClaude({ parts, tool, maxTokens = 1500 }) {
    const content = parts.map((p) => (p.image
      ? { type: 'image', source: { type: 'base64', media_type: p.image.mediaType, data: p.image.data } }
      : { type: 'text', text: p.text }));
    let res;
    try {
      res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model, max_tokens: maxTokens, tools: [tool], tool_choice: { type: 'tool', name: tool.name }, messages: [{ role: 'user', content }] }),
        signal: AbortSignal.timeout(60_000),
      });
    } catch (err) { logError('Anthropic request failed:', err.name); throw { code: 'upstream_error' }; }
    if (!res.ok) { logError('Anthropic API error:', res.status, (await res.text()).slice(0, 300)); throw { code: 'upstream_error' }; }
    const block = (await res.json()).content?.find((b) => b.type === 'tool_use');
    if (!block?.input) throw { code: 'invalid_json' };
    return block.input;
  };
}

export function createAI(env) {
  if (env.GEMINI_API_KEY) {
    const model = env.GEMINI_MODEL || 'gemini-3.6-flash';
    // Model dự phòng khi model chính quá tải hoặc lỗi tạm thời (đổi bằng GEMINI_FALLBACK_MODELS, cách nhau dấu phẩy).
    const fallbacks = (env.GEMINI_FALLBACK_MODELS ?? 'gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-flash-lite-latest').split(',').map((s) => s.trim()).filter((m) => m && m !== model);
    const groqVision = env.GROQ_VISION_MODEL || 'qwen/qwen3.8-27b';  // phân tích ảnh
    const groqText = env.GROQ_TEXT_MODEL || 'openai/gpt-oss-120b';   // lịch ăn (không có ảnh)
    const cfModel = env.CLOUDFLARE_MODEL || '@cf/google/gemma-4-26b-a4b-it';
    const backups = [];
    if (env.GROQ_API_KEY) backups.push({ name: 'Groq', label: `${groqVision} (ảnh) / ${groqText} (chữ)`, ask: createGroq({ apiKey: env.GROQ_API_KEY, visionModel: groqVision, textModel: groqText }) });
    if (env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_API_TOKEN) backups.push({ name: 'Cloudflare', label: cfModel, ask: createCloudflare({ accountId: env.CLOUDFLARE_ACCOUNT_ID, apiToken: env.CLOUDFLARE_API_TOKEN, model: cfModel }) });
    // Có dự phòng phía sau thì Gemini chỉ được dùng tối đa 45 giây và một vòng, để tổng thời gian chờ không dài hơn trước.
    const gemini = createGemini({ apiKey: env.GEMINI_API_KEY, models: [model, ...fallbacks], ...(backups.length && { totalBudget: 45_000, rounds: 1 }) });
    return {
      provider: backups.length ? 'Gemini, dự phòng ' + backups.map((b) => b.name).join(' rồi ') : 'Gemini',
      model: [model, ...fallbacks, ...backups.map((b) => b.label)].join(' → '),
      ask: async ({ parts, tool }) => {
        let error;
        try { return await gemini({ parts, schema: tool.input_schema }); }
        catch (err) { error = err; }
        for (const backup of backups) {
          console.log('AI trước đó không trả lời được (' + error.code + '): chuyển sang ' + backup.name);
          try { return await backup.ask({ parts, tool }); }
          catch (err) { error = err; }
        }
        throw error;
      },
    };
  }
  if (env.ANTHROPIC_API_KEY) {
    const model = env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';
    const ask = createClaude({ apiKey: env.ANTHROPIC_API_KEY, model });
    return { provider: 'Claude', model, ask: ({ parts, tool }) => ask({ parts, tool }) };
  }
  return null;
}
