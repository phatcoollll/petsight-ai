import { api, errorMessage } from './site.js';

const form = document.getElementById('authForm');
const mode = form.dataset.mode; // login | register
const params = new URLSearchParams(location.search);
// Chỉ chuyển tiếp về đường dẫn trong trang.
const next = (()=>{ const n = params.get('next') || ''; return /^\/(?![/\\])/.test(n) ? n : '/tai-khoan'; })();
document.querySelectorAll('[data-keep-next], [data-google]').forEach(a=>{ if(params.get('next')) a.href += '?next=' + encodeURIComponent(next); });

const $ = (id)=>document.getElementById(id);
const formErr = $('formErr');

// Quay về từ Google mà chưa đăng nhập được: máy chủ chuyển sang /dang-nhap?loi=...
const GOOGLE_ERRORS = {
  'google': 'Chưa đăng nhập được bằng Google. Hãy thử lại, hoặc dùng email và mật khẩu.',
  'google-huy': 'Bạn đã hủy đăng nhập bằng Google.',
  'google-het-han': 'Phiên đăng nhập bằng Google đã hết hạn. Hãy bấm lại nút Tiếp tục với Google.',
  'google-email': 'Email của tài khoản Google này chưa được xác minh nên chưa dùng để đăng nhập được.',
};
if(GOOGLE_ERRORS[params.get('loi')]){ formErr.textContent = GOOGLE_ERRORS[params.get('loi')]; formErr.classList.remove('hidden'); }
function fieldErr(id, msg){
  const p = $(id + 'Err'), input = $(id);
  p.textContent = msg || ''; p.classList.toggle('hidden', !msg);
  input.setAttribute('aria-invalid', String(!!msg));
}

form.addEventListener('submit', async e=>{
  e.preventDefault();
  formErr.classList.add('hidden');
  const email = $('email').value.trim(), password = $('password').value;
  let ok = true;
  fieldErr('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : (ok = false, 'Nhập email hợp lệ, ví dụ ten@gmail.com.'));
  fieldErr('password', mode === 'register' && password.length < 8 ? (ok = false, 'Mật khẩu cần ít nhất 8 ký tự.') : !password ? (ok = false, 'Nhập mật khẩu.') : '');
  if(!ok){ form.querySelector('[aria-invalid="true"]').focus(); return; }

  const btn = form.querySelector('button[type=submit]');
  const label = btn.textContent;
  btn.disabled = true; btn.textContent = mode === 'login' ? 'Đang đăng nhập…' : 'Đang tạo tài khoản…';
  try{
    await api(mode === 'login' ? '/api/auth/login' : '/api/auth/register',
      mode === 'login' ? { email, password } : { email, password, name: $('name').value.trim() });
    // Tài khoản mới: qua trang chào mừng để giới thiệu thú cưng, trang đó sẽ đưa về trang đang làm dở.
    location.replace(mode === 'register' ? '/chao-mung' + (next === '/tai-khoan' ? '' : '?next=' + encodeURIComponent(next)) : next);
  }catch(err){
    if(err.field === 'email') fieldErr('email', 'Nhập email hợp lệ.');
    else if(err.field === 'password') fieldErr('password', 'Mật khẩu cần từ 8 đến 200 ký tự.');
    else { formErr.textContent = errorMessage(err.code); formErr.classList.remove('hidden'); }
    btn.disabled = false; btn.textContent = label;
  }
});
