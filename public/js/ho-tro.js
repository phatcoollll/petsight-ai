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
  const form = $('wizForm'), steps = [...form.querySelectorAll('.wiz-q')], bars = [...form.querySelectorAll('.wiz-progress span')];
  const back = $('wizBack'), next = $('wizNext'), err = $('wizErr'), result = $('wizResult'), summary = $('wizSummary');
  const FIELDS = ['loai', 'dau-hieu', 'nguy-hiem'];
  let step = 0;

  const value = (name)=>(form.querySelector('input[name="' + name + '"]:checked') || {}).value || '';
  const labelOf = (name)=>{ const i = form.querySelector('input[name="' + name + '"]:checked'); return i ? i.closest('label').querySelector('b').textContent : ''; };

  function showStep(i, { focus } = {}){
    step = i;
    steps.forEach((s, k)=>{ s.hidden = k !== i; });
    bars.forEach((b, k)=>b.classList.toggle('on', k <= i));
    $('wizStep').textContent = 'Bước ' + (i + 1) + '/' + steps.length;
    back.hidden = i === 0;
    next.textContent = i === steps.length - 1 ? 'Xem hướng dẫn' : 'Tiếp tục';
    err.hidden = true;
    if(focus) steps[i].querySelector('legend').focus();
  }
  function renderSummary(){
    const items = FIELDS.map(labelOf).filter(Boolean);
    summary.innerHTML = '';
    if(!items.length){ const li = document.createElement('li'); li.className = 'ink-soft'; li.textContent = 'Chưa chọn gì'; summary.append(li); return; }
    items.forEach(t=>{ const li = document.createElement('li'); li.textContent = t; summary.append(li); });
  }
  form.addEventListener('change', ()=>{ err.hidden = true; renderSummary(); });
  back.addEventListener('click', ()=>showStep(step - 1, { focus:true }));
  form.addEventListener('submit', e=>{
    e.preventDefault();
    if(!value(FIELDS[step])){ err.hidden = false; steps[step].querySelector('input').focus(); return; }
    if(step < steps.length - 1) showStep(step + 1, { focus:true });
    else showResult();
  });

  // Ghi chú riêng theo loài (chỉ những điều đã có trong hướng dẫn)
  const NOTES = {
    'meo:bo-an': 'Với mèo: bỏ ăn quá 24 giờ đã cần đi khám, vì mèo nhịn lâu dễ bị bệnh gan.',
    'meo:non-tieu-chay': 'Với mèo: không để bé nhịn ăn lâu.',
    'meo:ngo-doc': 'Với mèo: hoa ly, kể cả phấn hoa, cực độc.',
  };
  const PHOTO_HELPS = ['ngua-da', 'mat', 'vet-thuong'];

  const el = (tag, cls, text)=>{ const n = document.createElement(tag); if(cls) n.className = cls; if(text) n.textContent = text; return n; };
  const linkBtn = (href, text, cls)=>{ const a = el('a', 'btn ' + cls, text); a.href = href; return a; };
  const answerBody = (id)=>{ const d = document.getElementById(id); return d ? d.querySelector('.sit-body').cloneNode(true) : null; };
  const answerTitle = (id)=>{ const d = document.getElementById(id); return d ? d.querySelector('.sit-q').textContent.trim() : ''; };

  function showResult(){
    const loai = value('loai'), sym = value('dau-hieu'), danger = value('nguy-hiem');
    result.innerHTML = '';
    // Thứ tự kiểm tra như mẫu: điều khớp đầu tiên thắng, mục cuối là phương án chung.
    if(danger === 'co' || sym === 'ngo-doc'){
      const box = el('div', 'urgent');
      box.append(el('p', 'urgent-title', 'Đưa bé đến cơ sở thú y ngay bây giờ'));
      box.append(el('p', 'mt-2', sym === 'ngo-doc' && danger !== 'co'
        ? 'Nghi ngộ độc luôn cần đi khám, kể cả khi bé chưa có biểu hiện gì. Đừng chờ theo dõi tại nhà.'
        : 'Bé có dấu hiệu nguy hiểm. Đừng chờ theo dõi tại nhà. Nên gọi trước để phòng khám chuẩn bị.'));
      const go = linkBtn('/suc-khoe?muc=phong-kham', 'Tìm phòng khám gần tôi', 'urgent-btn mt-5');
      box.append(go);
      result.append(box);
      const body = answerBody(sym === 'ngo-doc' ? 'ngo-doc' : 'cap-cuu');
      if(body){ if(sym === 'ngo-doc') result.append(el('h3', 'wiz-result-sub', answerTitle('ngo-doc'))); else body.classList.add('mt-6'); result.append(body); }
    } else if(sym === 'khac'){
      result.append(el('p', 'wiz-badge neutral', 'Chưa có hướng dẫn sẵn'));
      result.append(el('h3', 'wiz-result-title', 'Gửi ảnh hoặc hỏi bác sĩ thú y'));
      result.append(el('p', 'ink-soft mt-2', 'Dấu hiệu này chưa có trong các hướng dẫn. Nếu thấy được trên da, mắt, tai hoặc vết thương, hãy gửi ảnh để PetSight AI đánh giá mức độ khẩn cấp. Nếu bé mệt hơn hoặc bạn lo lắng, hãy gọi phòng khám.'));
      const row = el('div', 'flex flex-wrap gap-2 mt-5');
      row.append(linkBtn('/chan-doan', 'Phân tích ảnh', 'btn-primary'), linkBtn('/suc-khoe?muc=phong-kham', 'Tìm phòng khám', 'btn-quiet'), linkBtn('#tat-ca', 'Xem tất cả hướng dẫn', 'btn-quiet'));
      result.append(row);
    } else {
      if(danger === 'chua-ro'){
        const warn = el('div', 'wiz-unsure');
        warn.append(el('p', 'font-semibold', 'Không chắc thì hãy gọi phòng khám'));
        warn.append(el('p', 'mt-1', 'Mô tả cho bác sĩ những gì bạn thấy; họ sẽ nói bạn có cần đưa bé đến ngay không. Trong lúc chờ, làm theo hướng dẫn dưới đây.'));
        result.append(warn);
      }
      result.append(el('p', 'wiz-badge watch', 'Làm gì tại nhà và khi nào cần đi khám'));
      result.append(el('h3', 'wiz-result-title', answerTitle(sym)));
      const body = answerBody(sym);
      if(body) result.append(body);
      const row = el('div', 'flex flex-wrap gap-2 mt-2');
      if(PHOTO_HELPS.includes(sym)) row.append(linkBtn('/chan-doan', 'Gửi ảnh để đánh giá', 'btn-primary'));
      row.append(linkBtn('/suc-khoe?muc=phong-kham', 'Tìm phòng khám', PHOTO_HELPS.includes(sym) ? 'btn-quiet' : 'btn-primary'));
      result.append(row);
    }
    const note = NOTES[loai + ':' + sym] || (loai === 'khac' ? 'Hướng dẫn này viết cho chó và mèo. Với chim và các loài khác, nên hỏi bác sĩ thú y sớm hơn.' : '');
    if(note) result.append(el('p', 'wiz-note', note));
    const again = el('button', 'btn btn-quiet btn-sm mt-6', 'Hỏi lại từ đầu');
    again.type = 'button';
    again.addEventListener('click', ()=>{ form.reset(); renderSummary(); result.hidden = true; form.hidden = false; showStep(0, { focus:true }); });
    result.append(again);
    form.hidden = true;
    result.hidden = false;
    result.setAttribute('tabindex', '-1');
    result.focus();
  }
  showStep(0);
}
