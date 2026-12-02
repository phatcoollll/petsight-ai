// Đăng nhập bằng Google: OAuth 2.0 + OpenID Connect, luồng mã ủy quyền có PKCE. Không cần thư viện ngoài.
// Bật khi có GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET (xem README, mục "Đăng nhập bằng Google").
import crypto from 'node:crypto';
import express from 'express';
import { parseCookies } from './auth.js';
import { logError } from './security.js';

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
const STATE_COOKIE = 'ps_google';
const b64url = (buf) => buf.toString('base64url');
const sameText = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y); };

// Đọc id_token. Token lấy thẳng từ máy chủ token của Google qua HTTPS, nên theo OpenID Connect Core 3.1.3.7
// không bắt buộc kiểm chữ ký; vẫn kiểm nơi phát hành, ứng dụng nhận, hạn dùng và email đã được Google xác minh.
export function readIdToken(idToken, clientId, now = Date.now()) {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) throw new Error('id_token sai dạng');
  let p;
  try { p = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')); } catch { throw new Error('id_token không đọc được'); }
  if (!ISSUERS.includes(p.iss)) throw new Error('id_token: iss sai');
  if (!(Array.isArray(p.aud) ? p.aud : [p.aud]).includes(clientId)) throw new Error('id_token: aud sai');
  if (!(Number(p.exp) * 1000 > now)) throw new Error('id_token hết hạn');
  if (!p.sub) throw new Error('id_token thiếu sub');
  if (!(p.email_verified === true || p.email_verified === 'true') || !p.email) throw { code: 'google_unverified' };
  return { sub: String(p.sub), email: String(p.email).toLowerCase().slice(0, 254), name: String(p.name || '').replace(/\s+/g, ' ').trim().slice(0, 60) };
}

export function googleRouter({ db, sessions, siteUrl, clientId, clientSecret, secure, limit, safeNext }) {
  const r = express.Router();
  const redirectUri = siteUrl + '/api/auth/google/callback';
  const Q = {
    bySub: db.prepare('SELECT id FROM users WHERE google_sub = ?'),
    byEmail: db.prepare('SELECT id, google_sub FROM users WHERE email = ?'),
    link: db.prepare("UPDATE users SET google_sub = ?, name = CASE WHEN name = '' THEN ? ELSE name END WHERE id = ?"),
    insert: db.prepare("INSERT INTO users (email, name, password_hash, google_sub, created_at) VALUES (?, ?, '', ?, ?)"),
  };
  // Cookie tạm (10 phút) giữ state + PKCE verifier + trang cần quay về; chỉ gửi kèm đường dẫn đăng nhập Google.
  const cookie = (value, maxAge) => [`${STATE_COOKIE}=${value}`, 'Path=/api/auth/google', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`, ...(secure ? ['Secure'] : [])].join('; ');
  const fail = (res, code) => { res.append('Set-Cookie', cookie('', 0)); res.redirect(302, '/dang-nhap?loi=' + code); };

  // Bước 1: chuyển sang trang chọn tài khoản của Google.
  r.get('/auth/google', limit, (req, res) => {
    const state = b64url(crypto.randomBytes(24));
    const verifier = b64url(crypto.randomBytes(48));
    const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
    res.append('Set-Cookie', cookie(b64url(Buffer.from(JSON.stringify({ state, verifier, next: safeNext(req.query.next) }))), 600));
    const url = new URL(AUTH_URL);
    url.search = new URLSearchParams({
      client_id: clientId, redirect_uri: redirectUri, response_type: 'code', scope: 'openid email profile',
      state, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account',
    }).toString();
    res.redirect(302, url.toString());
  });

  // Bước 2: Google gửi mã về đây. Kiểm state, đổi mã lấy id_token, rồi đăng nhập.
  r.get('/auth/google/callback', limit, async (req, res) => {
    let saved = null;
    try { saved = JSON.parse(Buffer.from(parseCookies(req.headers.cookie)[STATE_COOKIE] || '', 'base64url').toString('utf8')); } catch { saved = null; }
    if (req.query.error) return fail(res, req.query.error === 'access_denied' ? 'google-huy' : 'google');
    const code = String(req.query.code || '');
    if (!saved?.state || !saved?.verifier || !code || !sameText(req.query.state || '', saved.state)) return fail(res, 'google-het-han');
    try {
      const tokenRes = await fetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: 'authorization_code', code_verifier: saved.verifier }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!tokenRes.ok) { logError('Google token error:', tokenRes.status, (await tokenRes.text()).slice(0, 200)); return fail(res, 'google'); }
      const g = readIdToken((await tokenRes.json()).id_token, clientId);

      // 1) Đã liên kết Google → đăng nhập. 2) Có tài khoản cùng email (Google đã xác minh email) → liên kết vào đó.
      // 3) Chưa có → tạo tài khoản mới không mật khẩu.
      let userId = Q.bySub.get(g.sub)?.id, created = false;
      if (!userId) {
        const same = Q.byEmail.get(g.email);
        if (same) {
          if (same.google_sub && same.google_sub !== g.sub) return fail(res, 'google');
          Q.link.run(g.sub, g.name, same.id);
          userId = same.id;
        } else {
          userId = Number(Q.insert.run(g.email, g.name, g.sub, Date.now()).lastInsertRowid);
          created = true;
        }
      }
      res.append('Set-Cookie', cookie('', 0));
      sessions.start(res, userId);
      // Tài khoản vừa tạo: qua trang chào mừng để giới thiệu thú cưng, rồi mới về trang đang làm dở.
      const next = safeNext(saved.next);
      res.redirect(302, created ? '/chao-mung' + (next === '/tai-khoan' ? '' : '?next=' + encodeURIComponent(next)) : next);
    } catch (err) {
      if (err?.code === 'google_unverified') return fail(res, 'google-email');
      logError('Google sign-in failed:', err);
      fail(res, 'google');
    }
  });

  return r;
}
