// Thư viện bệnh thường gặp nhìn thấy được qua ảnh (da, mắt, tai, vết thương, miệng) cho chó mèo.
// Dữ liệu gốc nằm ở đây, được nạp vào bảng `conditions` của cơ sở dữ liệu mỗi khi máy chủ khởi động.
// Phần phân tích ảnh buộc AI chọn mục khớp nhất (conditionId) và không cho mức độ thấp hơn minLevel của mục đó.
// Nội dung là kiến thức phổ thông để tham khảo, viết thận trọng; không thay thế bác sĩ thú y.

// minLevel: mức tối thiểu khi ảnh khớp mục này. good = theo dõi tại nhà, amber = khám trong 24 giờ, red = đi khám ngay.
export const CONDITIONS = [
  // ---- Da và lông ----
  { id: 'viem-da-di-ung', name: 'Viêm da dị ứng', aka: 'dị ứng da, dị ứng thức ăn, dị ứng môi trường', species: ['dog', 'cat'], area: 'da', minLevel: 'good', contagious: false,
    signs: 'Da đỏ, bé gãi hoặc liếm nhiều, thường ở bụng, nách, bàn chân, quanh mắt và tai; lông thưa do liếm.',
    homeCare: ['Ghi lại thức ăn, cát, nước giặt hay chỗ ở mới gần đây để kể cho bác sĩ.', 'Không tắm bằng dầu gội của người, không tắm quá thường xuyên.', 'Dùng vòng cổ chống liếm nếu bé làm trầy da.'],
    seeVet: 'Ngứa kéo dài hơn một tuần, da trầy chảy dịch hoặc có mùi, bé mất ngủ vì ngứa.' },
  { id: 'bo-chet', name: 'Bọ chét, viêm da do bọ chét', aka: 'bọ chét', species: ['dog', 'cat'], area: 'da', minLevel: 'good', contagious: false,
    signs: 'Chấm đen nhỏ như hạt tiêu trong lông (phân bọ chét), bọ nhỏ chạy nhanh, gãi nhiều ở lưng gần đuôi, nốt đỏ, rụng lông.',
    homeCare: ['Chải bằng lược bọ chét, nhúng lược vào nước xà phòng.', 'Dùng thuốc trị bọ chét đúng loài và cân nặng; không dùng thuốc của chó cho mèo vì có thể gây ngộ độc.', 'Giặt ổ nằm bằng nước nóng, hút bụi nhà, trị cho mọi thú cưng trong nhà.'],
    seeVet: 'Chó mèo con nhiều bọ chét (dễ thiếu máu), nướu nhợt, da nhiễm trùng hoặc rụng lông nhiều.' },
  { id: 've-bam', name: 'Ve bám trên da', aka: 've chó', species: ['dog', 'cat'], area: 'da', minLevel: 'good', contagious: false,
    signs: 'Hạt tròn màu xám hoặc nâu bám chặt vào da, to dần khi hút máu, hay gặp ở tai, cổ, kẽ chân.',
    homeCare: ['Gắp ve bằng nhíp sát da, kéo thẳng ra đều tay; không bóp thân ve, không đốt hay bôi dầu.', 'Sát trùng chỗ bị bám và rửa tay sau khi gắp.', 'Theo dõi bé trong 2 đến 3 tuần sau đó.'],
    seeVet: 'Bé lừ đừ, sốt, bỏ ăn, nướu nhợt hoặc chảy máu cam sau khi bị ve bám, vì ve có thể truyền bệnh.' },
  { id: 'nam-da', name: 'Nấm da (hắc lào)', aka: 'nấm, lác', species: ['dog', 'cat'], area: 'da', minLevel: 'amber', contagious: true,
    signs: 'Mảng rụng lông hình tròn, viền đỏ hoặc có vảy xám, thường ở mặt, tai, chân; có thể không ngứa.',
    homeCare: ['Đeo găng khi chạm vào vùng bệnh và rửa tay kỹ, vì nấm lây sang người.', 'Hạn chế cho trẻ nhỏ ôm bé; giặt ổ nằm, hút bụi thường xuyên.', 'Không tự bôi thuốc của người trước khi được khám.'],
    seeVet: 'Nên đi khám để xác nhận và nhận thuốc trị nấm phù hợp, nhất là khi trong nhà có trẻ nhỏ.' },
  { id: 'ghe', name: 'Ghẻ (do ký sinh trùng)', aka: 'ghẻ ngứa, ghẻ demodex, xà mâu', species: ['dog', 'cat'], area: 'da', minLevel: 'amber', contagious: true,
    signs: 'Rụng lông từng mảng, da dày lên, đóng vảy; ngứa dữ dội ở mép tai, khuỷu chân, bụng, hoặc rụng lông quanh mắt và mõm ở chó con.',
    homeCare: ['Tách bé khỏi thú cưng khác cho đến khi được khám.', 'Giặt ổ nằm, khăn và vòng cổ bằng nước nóng.', 'Không tự tắm thuốc diệt ký sinh dành cho gia súc.'],
    seeVet: 'Cần bác sĩ cạo da xét nghiệm để biết loại ghẻ và kê thuốc; một số loại ghẻ lây tạm thời sang người.' },
  { id: 'viem-da-cap', name: 'Viêm da cấp (điểm nóng)', aka: 'hot spot', species: ['dog'], area: 'da', minLevel: 'amber', contagious: false,
    signs: 'Mảng da đỏ, ướt, rỉ dịch, lông bết lại, xuất hiện rất nhanh trong vài giờ, bé đau và liếm liên tục.',
    homeCare: ['Rửa nhẹ bằng nước muối sinh lý rồi thấm khô, giữ vùng da khô thoáng.', 'Ngăn bé liếm gãi bằng vòng cổ chống liếm.', 'Cắt tỉa lông quanh vùng nếu bé để yên; không băng kín.'],
    seeVet: 'Vùng đỏ lan nhanh, có mùi hôi, rất đau, hoặc không đỡ sau 1 đến 2 ngày.' },
  { id: 'nhiem-trung-da', name: 'Nhiễm trùng da (viêm da mủ)', aka: 'mụn mủ, viêm nang lông', species: ['dog', 'cat'], area: 'da', minLevel: 'amber', contagious: false,
    signs: 'Mụn có đầu mủ vàng, nốt đỏ, vảy tròn bong tróc, vùng da có mùi; hay đi kèm ngứa.',
    homeCare: ['Không nặn mụn mủ.', 'Giữ vùng da sạch, khô; ngăn bé liếm gãi.', 'Ghi lại thời điểm bắt đầu và mức độ lan rộng.'],
    seeVet: 'Nên khám trong 1 đến 2 ngày; đi ngay nếu bé sốt, bỏ ăn hoặc vùng nhiễm trùng lan rộng.' },
  { id: 'khoi-u-da', name: 'Khối u, cục dưới da', aka: 'u mỡ, cục sưng', species: ['dog', 'cat'], area: 'da', minLevel: 'amber', contagious: false,
    signs: 'Cục nổi trên hoặc dưới da, mềm hoặc cứng, di động hoặc dính chặt; có thể loét hay chảy máu.',
    homeCare: ['Đo kích thước cục (so với đồng xu) và chụp ảnh để theo dõi.', 'Không nặn, không chích, không bôi thuốc lên cục.'],
    seeVet: 'Mọi cục mới nên được bác sĩ xem; đi sớm nếu cục lớn nhanh, cứng, dính chặt, loét hoặc chảy máu.' },
  { id: 'ap-xe', name: 'Áp xe', aka: 'ổ mủ, sưng mủ', species: ['dog', 'cat'], area: 'da', minLevel: 'amber', contagious: false,
    signs: 'Vùng sưng phồng, ấm, đau khi chạm, có thể vỡ ra chảy mủ; hay gặp ở mèo sau khi đánh nhau.',
    homeCare: ['Chườm khăn ấm vài phút, vài lần mỗi ngày.', 'Nếu đã vỡ, rửa nhẹ bằng nước muối sinh lý; không nặn mạnh.'],
    seeVet: 'Nên khám trong 24 giờ; đi ngay nếu bé sốt, lừ đừ hoặc bỏ ăn.' },
  { id: 'mun-cam-meo', name: 'Mụn cằm ở mèo', aka: 'mụn đầu đen ở cằm', species: ['cat'], area: 'da', minLevel: 'good', contagious: false,
    signs: 'Chấm đen như bã cà phê hoặc mụn nhỏ ở cằm và quanh môi dưới.',
    homeCare: ['Đổi bát nhựa sang bát inox hoặc sứ, rửa bát mỗi ngày.', 'Lau cằm nhẹ bằng khăn ấm sau khi ăn.', 'Không nặn mụn.'],
    seeVet: 'Cằm sưng đỏ, có mủ, chảy máu hoặc bé đau khi chạm.' },
  { id: 'bong', name: 'Bỏng', aka: 'bỏng nhiệt, bỏng hóa chất', species: ['dog', 'cat'], area: 'da', minLevel: 'amber', contagious: false,
    signs: 'Da đỏ, phồng rộp, rụng lông, da đổi màu trắng hoặc sẫm, bé đau khi chạm.',
    homeCare: ['Làm mát bằng nước mát (không dùng đá) khoảng 10 phút.', 'Không bôi dầu, bơ, kem đánh răng hay thuốc mỡ của người.', 'Phủ nhẹ bằng gạc sạch, ẩm trên đường đi khám.'],
    seeVet: 'Nên khám trong ngày; đi ngay nếu vùng bỏng rộng, sâu, ở mặt, hoặc do hóa chất.' },

  // ---- Mắt ----
  { id: 'viem-ket-mac', name: 'Viêm kết mạc', aka: 'đau mắt đỏ', species: ['dog', 'cat'], area: 'mat', minLevel: 'amber', contagious: false,
    signs: 'Lòng trắng hoặc mí mắt đỏ, chảy ghèn hoặc nước mắt, mắt hơi nheo.',
    homeCare: ['Lau ghèn bằng bông thấm nước muối sinh lý, mỗi mắt một miếng riêng.', 'Không nhỏ thuốc mắt của người.', 'Ngăn bé dụi mắt.'],
    seeVet: 'Nên khám trong 24 đến 48 giờ; đi ngay nếu bé nheo mắt nhiều hoặc mắt bị đục.' },
  { id: 'ton-thuong-giac-mac', name: 'Tổn thương, loét giác mạc', aka: 'xước mắt, loét mắt', species: ['dog', 'cat'], area: 'mat', minLevel: 'amber', contagious: false,
    signs: 'Bé nheo hoặc nhắm một mắt, chảy nước mắt nhiều, có vùng đục hay vết mờ trên mắt, hay dụi mắt.',
    homeCare: ['Ngăn bé dụi mắt (vòng cổ chống liếm nếu có).', 'Không nhỏ bất kỳ thuốc nào khi chưa được khám.'],
    seeVet: 'Nên đi khám ngay trong ngày, vì tổn thương giác mạc có thể nặng lên rất nhanh.' },
  { id: 'mat-anh-dao', name: 'Sa tuyến mí thứ ba (mắt anh đào)', aka: 'mắt anh đào', species: ['dog'], area: 'mat', minLevel: 'amber', contagious: false,
    signs: 'Khối tròn màu đỏ hồng nhô ra ở góc trong của mắt.',
    homeCare: ['Giữ vùng mắt sạch, ngăn bé dụi.', 'Không tự ấn khối đỏ vào trong.'],
    seeVet: 'Nên khám trong vài ngày để bác sĩ đặt lại tuyến, tránh khô mắt về sau.' },
  { id: 'chay-nuoc-mat', name: 'Chảy nước mắt, vệt ố quanh mắt', aka: 'ố mắt', species: ['dog', 'cat'], area: 'mat', minLevel: 'good', contagious: false,
    signs: 'Vệt nâu đỏ dưới khóe mắt, lông quanh mắt ẩm; mắt không đỏ, bé không nheo.',
    homeCare: ['Lau vùng dưới mắt mỗi ngày bằng khăn ẩm sạch, giữ khô.', 'Cắt tỉa gọn lông quanh mắt nếu lông chọc vào mắt.'],
    seeVet: 'Mắt đỏ, ghèn vàng hoặc xanh, bé nheo mắt, hoặc chảy nước mắt đột ngột nhiều hơn.' },
  { id: 'mat-duc-dot-ngot', name: 'Mắt đục, lồi hoặc đổi màu đột ngột', aka: 'tăng nhãn áp, viêm màng bồ đào, mắt lồi', species: ['dog', 'cat'], area: 'mat', minLevel: 'red', contagious: false,
    signs: 'Mắt bỗng đục mờ, xanh hoặc đỏ toàn bộ, nhãn cầu to hoặc lồi ra khỏi hốc mắt, bé đau, nheo hoặc mất thăng bằng.',
    homeCare: ['Giữ bé yên, ngăn dụi mắt.', 'Nếu nhãn cầu lồi ra: phủ bằng gạc sạch thấm nước muối sinh lý, không ấn vào.'],
    seeVet: 'Đi khám ngay bây giờ; mắt có thể mất thị lực trong vài giờ.' },

  // ---- Tai ----
  { id: 'viem-tai-ngoai', name: 'Viêm tai ngoài', aka: 'viêm tai, nhiễm nấm tai', species: ['dog', 'cat'], area: 'tai', minLevel: 'amber', contagious: false,
    signs: 'Mặt trong tai đỏ, có mùi, nhiều ráy nâu hoặc vàng, bé lắc đầu, gãi tai, nghiêng đầu.',
    homeCare: ['Chỉ lau phần tai nhìn thấy bằng bông khô; không ngoáy sâu bằng tăm bông.', 'Không nhỏ cồn, oxy già hay thuốc của người vào tai.'],
    seeVet: 'Nên khám trong 1 đến 2 ngày để bác sĩ soi màng nhĩ trước khi nhỏ thuốc; đi ngay nếu bé nghiêng đầu, mất thăng bằng.' },
  { id: 've-tai', name: 'Ve tai (ghẻ tai)', aka: 'rận tai', species: ['dog', 'cat'], area: 'tai', minLevel: 'good', contagious: true,
    signs: 'Ráy tai đen khô như bã cà phê, bé gãi tai liên tục; rất hay gặp ở mèo con.',
    homeCare: ['Tách bé khỏi thú cưng khác vì ve tai lây giữa các con vật.', 'Lau nhẹ phần tai ngoài, không ngoáy sâu.'],
    seeVet: 'Nên đi khám để có thuốc trị đúng loại; đi sớm nếu tai trầy chảy máu do gãi.' },
  { id: 'tu-mau-vanh-tai', name: 'Tụ máu vành tai', aka: 'sưng vành tai', species: ['dog', 'cat'], area: 'tai', minLevel: 'amber', contagious: false,
    signs: 'Vành tai sưng phồng, mềm như túi nước, thường sau khi bé lắc đầu, gãi tai mạnh.',
    homeCare: ['Không chọc, không nặn chỗ sưng.', 'Hạn chế bé lắc đầu; tìm nguyên nhân ngứa tai.'],
    seeVet: 'Nên khám trong vài ngày; chỗ sưng không tự hết và có thể làm tai biến dạng.' },

  // ---- Vết thương ----
  { id: 'vet-thuong-nong', name: 'Vết trầy, vết thương nông', aka: 'trầy xước', species: ['dog', 'cat'], area: 'vet-thuong', minLevel: 'good', contagious: false,
    signs: 'Vết xước hoặc rách nhỏ ở lớp da ngoài, ít chảy máu, không thấy mô bên dưới.',
    homeCare: ['Rửa bằng nước muối sinh lý, thấm khô.', 'Ngăn bé liếm vết thương.', 'Theo dõi sưng, đỏ, mủ trong vài ngày tới.'],
    seeVet: 'Vết thương sưng đỏ, có mủ, có mùi, hoặc không lành sau vài ngày.' },
  { id: 'vet-thuong-sau', name: 'Vết thương sâu, vết cắn, chảy máu', aka: 'vết rách, vết cắn', species: ['dog', 'cat'], area: 'vet-thuong', minLevel: 'red', contagious: false,
    signs: 'Vết rách sâu thấy mô bên dưới, vết cắn thủng da, chảy máu nhiều hoặc không cầm được.',
    homeCare: ['Ép gạc sạch lên vết thương 5 đến 10 phút để cầm máu.', 'Giữ bé ấm, yên, hạn chế di chuyển.'],
    seeVet: 'Đi khám ngay; vết cắn trông nhỏ vẫn có thể tổn thương sâu bên trong và dễ nhiễm trùng.' },
  { id: 'gay-mong', name: 'Gãy móng, chảy máu móng', aka: 'gãy móng', species: ['dog', 'cat'], area: 'vet-thuong', minLevel: 'good', contagious: false,
    signs: 'Móng nứt, gãy hoặc bật gốc, chảy máu ở đầu ngón, bé đi khập khiễng hoặc liếm chân.',
    homeCare: ['Ép gạc sạch hoặc bột cầm máu (có thể dùng bột ngô) lên đầu móng 5 phút.', 'Giữ chân sạch, khô.'],
    seeVet: 'Chảy máu quá 10 phút, móng gãy sát gốc, hoặc ngón chân sưng đỏ sau đó.' },

  // ---- Miệng ----
  { id: 'cao-rang', name: 'Cao răng, viêm nướu', aka: 'hôi miệng, viêm lợi', species: ['dog', 'cat'], area: 'mieng', minLevel: 'good', contagious: false,
    signs: 'Mảng vàng nâu bám trên răng, viền nướu đỏ, hơi thở hôi.',
    homeCare: ['Tập chải răng bằng kem đánh răng dành cho thú cưng (không dùng kem của người).', 'Theo dõi bé có ăn khó, chảy dãi hay không.'],
    seeVet: 'Nướu chảy máu, răng lung lay, bé bỏ ăn hoặc chảy dãi nhiều; nên lấy cao răng định kỳ.' },
  { id: 'nuou-bat-thuong', name: 'Nướu nhợt nhạt, xám hoặc tím tái', aka: 'nướu trắng, lưỡi tím', species: ['dog', 'cat'], area: 'mieng', minLevel: 'red', contagious: false,
    signs: 'Nướu hoặc lưỡi trắng bệch, xám hay tím thay vì màu hồng bình thường.',
    homeCare: ['Giữ bé yên, thoáng khí, không ép ăn uống.'],
    seeVet: 'Đi khám ngay bây giờ; đây là dấu hiệu thiếu máu, sốc hoặc thiếu oxy.' },
];

export const UNKNOWN_CONDITION = 'khong-xac-dinh';
const AREAS = { da: 'Da và lông', mat: 'Mắt', tai: 'Tai', 'vet-thuong': 'Vết thương', mieng: 'Miệng' };
export const AREA_LABELS = AREAS;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS conditions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  aka TEXT NOT NULL DEFAULT '',
  species TEXT NOT NULL,      -- danh sách cách nhau dấu phẩy: dog,cat
  area TEXT NOT NULL,
  min_level TEXT NOT NULL CHECK (min_level IN ('good','amber','red')),
  contagious INTEGER NOT NULL DEFAULT 0,
  signs TEXT NOT NULL,
  home_care TEXT NOT NULL,    -- JSON mảng chuỗi
  see_vet TEXT NOT NULL,
  sort INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);`;

// Nạp thư viện vào cơ sở dữ liệu: thêm mục mới, cập nhật mục đã có, bỏ mục không còn trong danh sách.
export function seedConditions(db, list = CONDITIONS) {
  db.exec(SCHEMA);
  const up = db.prepare(`INSERT INTO conditions (id, name, aka, species, area, min_level, contagious, signs, home_care, see_vet, sort, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET name = excluded.name, aka = excluded.aka, species = excluded.species, area = excluded.area,
      min_level = excluded.min_level, contagious = excluded.contagious, signs = excluded.signs, home_care = excluded.home_care,
      see_vet = excluded.see_vet, sort = excluded.sort, updated_at = excluded.updated_at`);
  const now = Date.now();
  db.exec('BEGIN');
  try {
    list.forEach((c, i) => up.run(c.id, c.name, c.aka || '', c.species.join(','), c.area, c.minLevel, c.contagious ? 1 : 0, c.signs, JSON.stringify(c.homeCare), c.seeVet, i, now));
    const ids = list.map((c) => c.id);
    db.prepare(`DELETE FROM conditions WHERE id NOT IN (${ids.map(() => '?').join(',')})`).run(...ids);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}

// Đọc thư viện từ cơ sở dữ liệu về đúng dạng như CONDITIONS.
export function loadConditions(db) {
  return db.prepare('SELECT * FROM conditions ORDER BY sort').all().map((r) => ({
    id: r.id, name: r.name, aka: r.aka, species: r.species.split(','), area: r.area, minLevel: r.min_level,
    contagious: !!r.contagious, signs: r.signs, homeCare: JSON.parse(r.home_care), seeVet: r.see_vet,
  }));
}
