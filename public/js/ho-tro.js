// Trang Trung tâm hỗ trợ (/ho-tro): tìm theo dấu hiệu (không phân biệt dấu), lọc theo chủ đề, chia nhóm.
// Đến từ trang chủ: ?q=... điền sẵn ô tìm; #ma-muc (ví dụ #ngo-doc) mở đúng câu trả lời.
import './site.js';

const $ = (id)=>document.getElementById(id);
const norm = (s)=>s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const helpList = $('helpList'), helpSearch = $('helpSearch'), helpCount = $('helpCount');

// Mỗi mục có hai bộ từ: tiêu đề + từ khóa (tìm trước), và toàn bộ nội dung (chỉ dùng khi tiêu đề không khớp mục nào).
// So khớp theo đầu từ: "anh" khớp "ảnh" nhưng không khớp "xanh".
const toWords = (s)=>norm(s).split(/[^a-z0-9]+/).filter(Boolean);
const helpItems = [...helpList.querySelectorAll('details')].map(d=>({
  d, cat: d.dataset.cat,
  head: toWords(d.querySelector('summary').textContent + ' ' + (d.dataset.keywords || '')),
  all: toWords(d.textContent + ' ' + (d.dataset.keywords || '')),
}));
const hasAll = (query, words)=>query.every(q=>words.some(w=>w.startsWith(q)));
const catButtons = [...document.querySelectorAll('.help-cats [data-cat]')];
let helpCat = 'all';

function applyHelp({ openSingle } = {}){
  const raw = helpSearch.value.trim();
  const words = toWords(raw);
  const inCat = helpItems.filter(it=>helpCat === 'all' || it.cat === helpCat);
  let hits = inCat.filter(it=>hasAll(words, it.head));
  if(!hits.length) hits = inCat.filter(it=>hasAll(words, it.all));
  helpItems.forEach(it=>{ it.d.hidden = !hits.includes(it); });
  // Nhóm không còn mục nào thì ẩn; số đếm của nhóm theo kết quả đang hiện.
  helpList.querySelectorAll('.help-group').forEach(g=>{
    const n = [...g.querySelectorAll('details')].filter(d=>!d.hidden).length;
    g.hidden = n === 0;
    g.querySelector('.hg-count').textContent = n;
  });
  const shown = hits.length, last = hits[hits.length - 1];
  helpList.hidden = shown === 0;
  $('helpEmpty').hidden = shown !== 0;
  $('helpTerm').textContent = raw;
  $('helpClear').hidden = !raw;
  helpCount.textContent = !words.length && helpCat === 'all' ? helpItems.length + ' hướng dẫn và câu hỏi'
    : shown ? 'Có ' + shown + ' kết quả phù hợp' : 'Không có kết quả phù hợp';
  if(openSingle && shown === 1) last.d.open = true;
}
function setHelpCat(cat){
  helpCat = cat;
  catButtons.forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
}
function resetHelp(){ helpSearch.value = ''; setHelpCat('all'); applyHelp(); }

helpSearch.addEventListener('input', ()=>applyHelp());
helpSearch.addEventListener('keydown', e=>{ if(e.key === 'Enter'){ e.preventDefault(); applyHelp({ openSingle:true }); } });
catButtons.forEach(b=>b.addEventListener('click', ()=>{ setHelpCat(b.dataset.cat); applyHelp(); }));
$('helpClear').addEventListener('click', ()=>{ helpSearch.value = ''; applyHelp(); helpSearch.focus(); });
$('helpReset').addEventListener('click', ()=>{ resetHelp(); helpSearch.focus(); });

// Mở một câu trả lời theo mã (từ #ma-muc trên địa chỉ), bỏ bộ lọc nếu mục đó đang bị ẩn.
function openSituation(id){
  const d = document.getElementById(id);
  if(!d || d.tagName !== 'DETAILS' || !helpList.contains(d)) return;
  if(d.hidden) resetHelp();
  d.open = true;
  d.classList.remove('flash'); void d.offsetWidth; d.classList.add('flash');
  d.scrollIntoView({ block:'center' });
  d.querySelector('summary').focus({ preventScroll:true });
}

const q = new URLSearchParams(location.search).get('q');
if(q){ helpSearch.value = q; applyHelp({ openSingle:true }); }
if(location.hash) openSituation(decodeURIComponent(location.hash.slice(1)));
window.addEventListener('hashchange', ()=>openSituation(decodeURIComponent(location.hash.slice(1))));

// ---- Trợ lý hỏi 3 câu (theo mẫu "Answer Router FAQ" của 21st.dev) ----
// Câu trả lời lấy thẳng từ các mục trong danh sách bên dưới, nên chỉ có một nơi giữ nội dung.
const wiz = $('tro-ly');
if(wiz){
  wiz.hidden = false;
  const form = $('wizForm'), allSteps = [...form.querySelectorAll('.wiz-q')], progress = form.querySelector('.wiz-progress');
  const back = $('wizBack'), next = $('wizNext'), err = $('wizErr'), result = $('wizResult'), summary = $('wizSummary');
  const otherBox = $('wizOtherBox'), otherInput = $('wizOther');
  const speciesBox = $('wizSpeciesBox'), speciesInput = $('wizSpecies'), side = wiz.querySelector('.wiz-side');
  // Thứ tự trong khung "Bạn đã chọn"; câu "Bé là con gì?" gộp vào ô loài nên không đứng riêng.
  const FIELDS = ['loai', 'dau-hieu', 'nguy-hiem'];
  // Câu dấu hiệu chọn được nhiều nên có lời nhắc riêng
  const ERRORS = { 'dau-hieu':'Hãy chọn ít nhất một dấu hiệu để tiếp tục.' };
  const ERROR_ONE = 'Hãy chọn một câu trả lời để tiếp tục.';
  // Tên gọi trong câu (chữ thường) cho từng con ở câu "Bé là con gì?"
  const ANIMAL = { tho:'thỏ', chim:'chim', chuot:'chuột cảnh', 'bo-sat':'bò sát' };
  let step = 0;

  const checked = (name)=>[...form.querySelectorAll('input[name="' + name + '"]:checked')];
  const values = (name)=>checked(name).map(i=>i.value);
  const value = (name)=>values(name)[0] || '';
  const labelOf = (input)=>input.closest('label').querySelector('b').textContent;
  const otherText = ()=>otherBox.hidden ? '' : otherInput.value.trim().replace(/\s+/g, ' ');
  // Loài khác: người dùng tự gõ tên loài (chỉ dùng trên trang, không gửi đi đâu)
  const speciesText = ()=>speciesBox.hidden ? '' : speciesInput.value.trim().replace(/\s+/g, ' ');
  const shorten = (s, n)=>s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
  const capital = (s)=>s.charAt(0).toUpperCase() + s.slice(1);
  // Tên con vật khi chọn "Loài khác": theo câu "Bé là con gì?", hoặc tên tự gõ nếu chọn "Con khác"
  const animalName = ()=>{
    if(value('loai') !== 'khac') return '';
    const con = value('con');
    return con === 'khac' ? speciesText() : (ANIMAL[con] || '');
  };
  // Các câu đang áp dụng: câu "Bé là con gì?" chỉ có khi câu 1 chọn "Loài khác"
  const steps = ()=>allSteps.filter(s=>!s.dataset.only || s.dataset.only === value('loai'));

  function showStep(i, { focus } = {}){
    const list = steps();
    step = i;
    allSteps.forEach(s=>{ s.hidden = s !== list[i]; });
    if(progress.children.length !== list.length) progress.innerHTML = list.map(()=>'<span></span>').join('');
    [...progress.children].forEach((b, k)=>b.classList.toggle('on', k <= i));
    $('wizStep').textContent = 'Bước ' + (i + 1) + '/' + list.length;
    $('wizTitle').textContent = 'Trả lời ' + list.length + ' câu, xem nên làm gì';
    back.hidden = i === 0;
    next.textContent = i === list.length - 1 ? 'Xem hướng dẫn' : 'Tiếp tục';
    err.hidden = true;
    err.textContent = ERRORS[list[i].dataset.field] || ERROR_ONE;
    if(focus) list[i].querySelector('legend').focus();
  }
  function renderSummary(){
    const items = FIELDS.flatMap(name=>checked(name).map(i=>
      i.value === 'khac' && name === 'dau-hieu' && otherText() ? 'Khác: ' + shorten(otherText(), 40)
      : i.value === 'khac' && name === 'loai' && animalName() ? capital(shorten(animalName(), 30))
      : labelOf(i)));
    summary.innerHTML = '';
    if(!items.length){ const li = document.createElement('li'); li.className = 'ink-soft'; li.textContent = 'Chưa chọn gì'; summary.append(li); return; }
    items.forEach(t=>{ const li = document.createElement('li'); li.textContent = t; summary.append(li); });
  }
  form.addEventListener('change', ()=>{
    err.hidden = true;
    otherBox.hidden = !values('dau-hieu').includes('khac');
    speciesBox.hidden = value('con') !== 'khac';
    side.dataset.pet = value('loai'); // đổi hình bên cạnh: chó, mèo hoặc dấu hỏi
    renderSummary();
    showStep(step); // số câu có thể đổi (thêm/bớt câu "Bé là con gì?")
  });
  otherInput.addEventListener('input', renderSummary);
  speciesInput.addEventListener('input', renderSummary);
  back.addEventListener('click', ()=>showStep(step - 1, { focus:true }));
  form.addEventListener('submit', e=>{
    e.preventDefault();
    const list = steps(), cur = list[step];
    if(!values(cur.dataset.field).length){ err.hidden = false; cur.querySelector('input').focus(); return; }
    if(step < list.length - 1) showStep(step + 1, { focus:true });
    else showResult();
  });

  // Ghi chú riêng theo loài (chỉ những điều đã có trong hướng dẫn)
  const NOTES = {
    'meo:bo-an': 'Với mèo: bỏ ăn quá 24 giờ đã cần đi khám, vì mèo nhịn lâu dễ bị bệnh gan.',
    'meo:non-tieu-chay': 'Với mèo: không để bé nhịn ăn lâu.',
    'meo:ngo-doc': 'Với mèo: hoa ly, kể cả phấn hoa, cực độc.',
  };
  // Lưu ý ngắn cho từng con ở câu "Bé là con gì?" (luôn kèm lời khuyên hỏi bác sĩ thú y)
  const ANIMAL_NOTES = {
    tho: 'Với thỏ: bỏ ăn hoặc không đi phân quá 12 giờ là tình huống cần đi khám ngay, vì đường ruột của thỏ có thể ngừng hoạt động.',
    chim: 'Với chim: chim thường giấu bệnh. Nếu bé xù lông, ngủ nhiều hoặc ngồi dưới đáy lồng, hãy đưa đi khám sớm.',
    chuot: 'Với chuột cảnh: cơ thể nhỏ nên mất nước rất nhanh khi tiêu chảy hoặc bỏ ăn, đừng chờ lâu.',
    'bo-sat': 'Với bò sát: nhiều vấn đề đến từ nhiệt độ và ánh sáng trong chuồng. Kiểm tra đèn sưởi, đèn UVB và hỏi bác sĩ thú y có khám bò sát.',
  };
  const PHOTO_HELPS = ['ngua-da', 'mat', 'vet-thuong'];

  const el = (tag, cls, text)=>{ const n = document.createElement(tag); if(cls) n.className = cls; if(text) n.textContent = text; return n; };
  const linkBtn = (href, text, cls)=>{ const a = el('a', 'btn ' + cls, text); a.href = href; return a; };
  const answerBody = (id)=>{ const d = document.getElementById(id); return d ? d.querySelector('.sit-body').cloneNode(true) : null; };
  const answerTitle = (id)=>{ const d = document.getElementById(id); return d ? d.querySelector('.sit-q').textContent.trim() : ''; };
  // Dấu hiệu người dùng tự gõ: chỉ hiện lại trên trang, không gửi đi đâu
  const described = (text)=>{ const p = el('p', 'wiz-note'); p.append('Bạn mô tả: ', el('b', '', '“' + text + '”'), '. Khi gọi phòng khám, hãy kể đúng những gì bạn đã ghi.'); return p; };

  function showResult(){
    const loai = value('loai'), syms = values('dau-hieu'), danger = value('nguy-hiem'), other = otherText();
    const poison = syms.includes('ngo-doc'), hasOther = syms.includes('khac');
    const guides = syms.filter(s=>s !== 'ngo-doc' && s !== 'khac'); // các dấu hiệu có hướng dẫn chăm sóc tại nhà
    result.innerHTML = '';
    // Thứ tự kiểm tra như mẫu: khẩn cấp thắng trước, sau đó đến các hướng dẫn, mục "khác" là phương án chung.
    if(danger === 'co' || poison){
      const box = el('div', 'urgent');
      box.append(el('p', 'urgent-title', 'Đưa bé đến cơ sở thú y ngay bây giờ'));
      box.append(el('p', 'mt-2', poison && danger !== 'co'
        ? 'Nghi ngộ độc luôn cần đi khám, kể cả khi bé chưa có biểu hiện gì. Đừng chờ theo dõi tại nhà.'
        : 'Bé có dấu hiệu nguy hiểm. Đừng chờ theo dõi tại nhà. Nên gọi trước để phòng khám chuẩn bị.'));
      box.append(linkBtn('/suc-khoe?muc=phong-kham', 'Tìm phòng khám gần tôi', 'urgent-btn mt-5'));
      result.append(box);
      const body = answerBody(poison ? 'ngo-doc' : 'cap-cuu');
      if(body){ if(poison) result.append(el('h3', 'wiz-result-sub', answerTitle('ngo-doc'))); else body.classList.add('mt-6'); result.append(body); }
      // Các dấu hiệu còn lại: nhắc kể cho bác sĩ, kèm đường dẫn tới hướng dẫn của từng dấu hiệu
      if(guides.length || hasOther){
        result.append(el('h3', 'wiz-result-sub', 'Các dấu hiệu khác bạn đã chọn'));
        result.append(el('p', 'ink-soft', 'Hãy kể cả những dấu hiệu này cho bác sĩ. Đi khám trước, đọc hướng dẫn sau.'));
        if(guides.length){
          const ul = el('ul', 'mt-3 grid gap-1.5');
          guides.forEach(id=>{ const li = el('li'); const a = el('a', 'link', answerTitle(id)); a.href = '#' + id; li.append(a); ul.append(li); });
          result.append(ul);
        }
        if(other) result.append(described(other));
      }
    } else {
      if(danger === 'chua-ro'){
        const warn = el('div', 'wiz-unsure');
        warn.append(el('p', 'font-semibold', 'Không chắc thì hãy gọi phòng khám'));
        warn.append(el('p', 'mt-1', 'Mô tả cho bác sĩ những gì bạn thấy; họ sẽ nói bạn có cần đưa bé đến ngay không. Trong lúc chờ, làm theo hướng dẫn dưới đây.'));
        result.append(warn);
      }
      if(guides.length){
        result.append(el('p', 'wiz-badge watch', 'Làm gì tại nhà và khi nào cần đi khám'));
        if(guides.length === 1){
          result.append(el('h3', 'wiz-result-title', answerTitle(guides[0])));
          const body = answerBody(guides[0]);
          if(body) result.append(body);
        } else {
          result.append(el('h3', 'wiz-result-title', 'Hướng dẫn cho ' + guides.length + ' dấu hiệu bạn chọn'));
          result.append(el('p', 'wiz-note', 'Bé có nhiều dấu hiệu cùng lúc. Nếu các dấu hiệu kéo dài hoặc nặng hơn, hãy gọi phòng khám sớm, đừng chỉ theo dõi tại nhà.'));
          guides.forEach(id=>{
            result.append(el('h3', 'wiz-result-sub', answerTitle(id)));
            const body = answerBody(id);
            if(body) result.append(body);
          });
        }
      }
      if(hasOther){
        if(guides.length) result.append(el('h3', 'wiz-result-sub', 'Dấu hiệu khác'));
        else {
          result.append(el('p', 'wiz-badge neutral', 'Chưa có hướng dẫn sẵn'));
          result.append(el('h3', 'wiz-result-title', 'Gửi ảnh hoặc hỏi bác sĩ thú y'));
        }
        if(other) result.append(described(other));
        result.append(el('p', 'ink-soft mt-2', 'Dấu hiệu này chưa có trong các hướng dẫn. Nếu thấy được trên da, mắt, tai hoặc vết thương, hãy gửi ảnh để PetSight AI đánh giá mức độ khẩn cấp. Nếu bé mệt hơn hoặc bạn lo lắng, hãy gọi phòng khám.'));
      }
      const photo = hasOther || guides.some(s=>PHOTO_HELPS.includes(s));
      const row = el('div', 'flex flex-wrap gap-2 ' + (hasOther ? 'mt-5' : 'mt-2'));
      if(photo) row.append(linkBtn('/chan-doan', hasOther && !guides.length ? 'Phân tích ảnh' : 'Gửi ảnh để đánh giá', 'btn-primary'));
      row.append(linkBtn('/suc-khoe?muc=phong-kham', 'Tìm phòng khám', photo ? 'btn-quiet' : 'btn-primary'));
      if(hasOther && !guides.length) row.append(linkBtn('#tat-ca', 'Xem tất cả hướng dẫn', 'btn-quiet'));
      result.append(row);
    }
    const notes = syms.map(s=>NOTES[loai + ':' + s]).filter(Boolean);
    if(loai === 'khac'){
      const who = animalName() ? animalName().toLowerCase() : 'các loài khác';
      notes.push('Hướng dẫn này viết cho chó và mèo. Với ' + who + ', nên hỏi bác sĩ thú y sớm hơn, tốt nhất là nơi có khám thú cưng đặc biệt (thú ngoại lai).');
      if(ANIMAL_NOTES[value('con')]) notes.push(ANIMAL_NOTES[value('con')]);
    }
    notes.forEach(n=>result.append(el('p', 'wiz-note', n)));
    const again = el('button', 'btn btn-quiet btn-sm mt-6', 'Hỏi lại từ đầu');
    again.type = 'button';
    again.addEventListener('click', ()=>{ form.reset(); otherBox.hidden = true; speciesBox.hidden = true; side.dataset.pet = ''; renderSummary(); result.hidden = true; form.hidden = false; showStep(0, { focus:true }); });
    // (form.reset() bỏ chọn "Loài khác" nên câu "Bé là con gì?" cũng tự biến mất khỏi danh sách câu hỏi)
    result.append(again);
    form.hidden = true;
    result.hidden = false;
    result.setAttribute('tabindex', '-1');
    result.focus();
  }
  showStep(0);
}
