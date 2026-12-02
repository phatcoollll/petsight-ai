// Hồ sơ thú cưng dùng chung cho trang Chào mừng và trang Tài khoản:
// dòng mô tả ngắn, ảnh đại diện, và ô chọn ảnh (dùng khung ảnh chung của photo.js).
import { esc, errorMessage, SPECIES_LABEL } from './site.js';
import { setupPhoto } from './photo.js';

export function petDetails(p){
  return [SPECIES_LABEL[p.species], p.breed, p.age, p.weight ? String(p.weight).replace('.', ',') + ' kg' : '', p.neutered === 'no' ? 'chưa triệt sản' : 'đã triệt sản']
    .filter(Boolean).map(esc).join(', ');
}

// Ảnh đại diện tròn; chưa có ảnh thì hiện dấu chân. v: số phiên bản để trình duyệt tải lại sau khi đổi ảnh.
export function petAvatar(p, size = 'w-14 h-14', v = ''){
  return p.hasPhoto
    ? '<img src="/api/pets/' + p.id + '/photo' + (v ? '?v=' + v : '') + '" alt="" class="' + size + ' rounded-full object-cover shrink-0" loading="lazy">'
    : '<span class="pet-avatar-empty ' + size + '" aria-hidden="true"><svg><use href="#i-paw"/></svg></span>';
}

// Cắt giữa thành ảnh vuông, cạnh tối đa 320px, JPEG; máy chủ nhận tối đa 80KB.
async function squareThumb(dataURL){
  try{
    const img = new Image(); img.src = dataURL; await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement('canvas'); c.width = c.height = Math.min(320, side);
    c.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, c.width, c.height);
    for(const q of [0.82, 0.7, 0.55]){ const out = c.toDataURL('image/jpeg', q); if(out.length < 100000) return out; }
  }catch(e){ /* ảnh không đọc được */ }
  return null;
}

/**
 * root: khối .pet-photo-field gồm button.pet-photo (có img.vf-photo), input[type=file],
 * nút [data-photo-clear] và đoạn lỗi [data-photo-err].
 * value(): undefined = không đổi ảnh, null = bỏ ảnh, chuỗi data URL = ảnh mới.
 */
export function setupPetPhoto(root){
  const frame = root.querySelector('.pet-photo'), input = root.querySelector('input[type=file]');
  const clearBtn = root.querySelector('[data-photo-clear]'), err = root.querySelector('[data-photo-err]');
  const img = frame.querySelector('.vf-photo');
  let changed = false, thumb = null, pending = Promise.resolve(), silent = false;

  const showErr = (msg)=>{ err.textContent = msg || ''; err.classList.toggle('hidden', !msg); };
  const sync = ()=>clearBtn.classList.toggle('hidden', !frame.classList.contains('has-photo'));
  const photo = setupPhoto({
    frame, input,
    onError: (code)=>showErr(errorMessage(code)),
    onChange: (file)=>{
      if(silent) return;
      showErr('');
      changed = true;
      if(!file){ thumb = null; sync(); return; }
      pending = squareThumb(photo.dataURL).then(t=>{
        if(!t){ showErr('Chưa đọc được ảnh này. Hãy chọn ảnh khác.'); photo.clear(); return; }
        thumb = t; img.src = t; sync();
      });
    },
  });
  clearBtn.addEventListener('click', ()=>{ photo.clear(); frame.focus(); });

  // Hiện ảnh đang có (hoặc khung trống) khi mở form; chưa tính là thay đổi.
  function set(url){
    silent = true; photo.clear(); silent = false;
    changed = false; thumb = null; showErr('');
    if(url){
      img.src = url; img.hidden = false;
      frame.classList.add('has-photo');
      frame.setAttribute('aria-label', 'Đã có ảnh của bé. Bấm để đổi ảnh khác.');
    }
    sync();
  }
  return {
    set,
    async value(){ await pending; return changed ? thumb : undefined; },
  };
}
