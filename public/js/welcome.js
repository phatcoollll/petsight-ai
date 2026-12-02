// Trang Chào mừng (/chao-mung): ngay sau khi tạo tài khoản, mời giới thiệu thú cưng
// (ảnh, tên, loài, giống, tuổi, cân nặng, triệt sản, dị ứng, lời giới thiệu). "Để sau" về trang đang làm dở.
import { esc, api, apiGet, errorMessage, loadLocalProfile, saveLocalProfile } from './site.js';
import { petDetails, petAvatar, setupPetPhoto } from './pet-profile.js';

const $ = (id)=>document.getElementById(id);
const params = new URLSearchParams(location.search);
// Chỉ chuyển tiếp về đường dẫn trong trang.
const next = (()=>{ const n = params.get('next') || ''; return /^\/(?![/\\])/.test(n) ? n : '/tai-khoan'; })();
const form = $('welcomeForm'), formErr = $('formErr'), done = $('welcomeDone');
const F = { name:'wName', species:'wSpecies', breed:'wBreed', age:'wAge', weight:'wWeight', neutered:'wNeutered', allergies:'wAllergies', about:'wAbout' };
const photo = setupPetPhoto($('wPhotoField'));
const toLogin = ()=>{ location.href = '/dang-nhap?next=' + encodeURIComponent(location.pathname + location.search); };
$('skipLink').href = next;

apiGet('/api/me').then(({ user })=>{
  if(!user){ toLogin(); return; }
  if(user.name) $('welcomeTitle').textContent = 'Chào mừng, ' + user.name + '!';
}).catch(()=>{});

// Hồ sơ lưu trên trình duyệt từ lúc chưa đăng nhập: điền sẵn, lưu xong thì xóa bản trên trình duyệt.
let fromLocal = false;
function fillFromLocal(){
  const local = loadLocalProfile();
  if(!local || !local.name) return;
  fromLocal = true;
  Object.keys(F).forEach(k=>{ if(local[k] != null && local[k] !== '') $(F[k]).value = local[k]; });
  $('localNote').hidden = false;
}
fillFromLocal();

function fieldErr(id, msg){
  const p = $(id + 'Err'), input = $(id);
  p.textContent = msg || ''; p.classList.toggle('hidden', !msg);
  input.setAttribute('aria-invalid', String(!!msg));
}
function resetForm(){
  form.reset(); photo.set(null);
  ['wName', 'wWeight'].forEach(id=>fieldErr(id, ''));
  formErr.classList.add('hidden'); $('localNote').hidden = true;
}

form.addEventListener('submit', async e=>{
  e.preventDefault();
  formErr.classList.add('hidden');
  const body = {}; Object.keys(F).forEach(k=>{ body[k] = $(F[k]).value.trim(); });
  const w = body.weight === '' ? null : Number(body.weight.replace(',', '.'));
  let ok = true;
  fieldErr('wName', body.name ? '' : (ok = false, 'Nhập tên của bé.'));
  fieldErr('wWeight', w === null || (w >= 0.1 && w <= 150) ? '' : (ok = false, 'Cân nặng cần từ 0,1 đến 150 kg.'));
  if(!ok){ form.querySelector('[aria-invalid="true"]').focus(); return; }

  const btn = form.querySelector('button[type=submit]');
  const label = btn.textContent;
  btn.disabled = true; btn.textContent = 'Đang lưu…';
  try{
    const p = await photo.value();
    if(p) body.photo = p;
    const { pet } = await api('/api/pets', body);
    if(fromLocal){ saveLocalProfile(null); fromLocal = false; }
    showDone(pet);
  }catch(err){
    if(err.code === 'unauthorized') return toLogin();
    if(err.field === 'name') fieldErr('wName', 'Nhập tên của bé.');
    else if(err.field === 'weight') fieldErr('wWeight', 'Cân nặng cần từ 0,1 đến 150 kg.');
    else { formErr.textContent = err.field === 'photo' ? 'Ảnh chưa lưu được. Hãy chọn ảnh khác hoặc bỏ ảnh.' : errorMessage(err.code); formErr.classList.remove('hidden'); }
  }finally{ btn.disabled = false; btn.textContent = label; }
});

// Lưu xong: chào bé, gợi ý việc tiếp theo.
function showDone(pet){
  const primary = next !== '/tai-khoan'
    ? '<a class="btn btn-primary" href="' + esc(next) + '">Tiếp tục việc đang làm</a>'
    : '<a class="btn btn-primary" href="/chan-doan?pet=' + pet.id + '">Phân tích ảnh cho ' + esc(pet.name) + '</a>';
  done.innerHTML = '<h2 id="doneTitle" class="t-h2">Rất vui được làm quen với ' + esc(pet.name) + '!</h2>'
    + '<p class="ink-soft mt-2">Hồ sơ của bé đã lưu vào tài khoản. Khi dùng các công cụ, chọn ' + esc(pet.name) + ' ở đầu trang để tự điền thông tin.</p>'
    + '<div class="flex items-center gap-4 mt-5 py-4 border-t border-b border-line">' + petAvatar(pet, 'w-16 h-16', Date.now())
    +   '<div class="min-w-0"><p class="serif text-xl">' + esc(pet.name) + '</p><p class="ink-soft text-[.9375rem]">' + petDetails(pet) + '</p>'
    +   (pet.about ? '<p class="text-[.9375rem] mt-1">' + esc(pet.about) + '</p>' : '') + '</div></div>'
    + '<div class="flex flex-wrap gap-2 mt-5">' + primary
    +   '<button type="button" id="addAnother" class="btn btn-quiet">Thêm bé khác</button>'
    +   (next !== '/tai-khoan' ? '' : '<a class="btn btn-quiet" href="/tai-khoan">Đến trang tài khoản</a>') + '</div>';
  form.hidden = true;
  done.hidden = false;
  done.focus();
  $('addAnother').addEventListener('click', ()=>{
    resetForm(); done.hidden = true; form.hidden = false;
    $('skipLink').textContent = 'Xong'; // đã lưu ít nhất một bé
    $('wName').focus();
  });
}
