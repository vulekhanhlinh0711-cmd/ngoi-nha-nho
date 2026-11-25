// P56: lời luận giải có sẵn (không cần mạng): ý nghĩa 12 cung, 14 chính tinh, phụ tinh, vận hạn năm & tháng.
import { CAN, CHI, NAP_AM_NGHIA, hanhOf } from './lunar.js';
import { opposite, palaceOf, palaceScore, yearFortune } from './tuvi.js';

export const CUNG_INFO = {
  'Mệnh': ['bản thân', 'tính cách, năng lực và con đường chung của cả đời'],
  'Huynh Đệ': ['anh chị em', 'anh chị em, người thân ngang hàng, cộng sự gần'],
  'Phu Thê': ['hôn nhân', 'người bạn đời, đời sống vợ chồng và cách mình yêu thương'],
  'Tử Tức': ['con cái', 'con cái, học trò, sự sáng tạo và những gì mình vun đắp'],
  'Tài Bạch': ['tiền bạc', 'cách kiếm tiền, giữ tiền và dùng tiền'],
  'Tật Ách': ['sức khỏe', 'sức khỏe, bệnh tật và tai ách cần đề phòng'],
  'Thiên Di': ['ra ngoài', 'đi xa, giao tiếp xã hội, cơ hội bên ngoài và cách người đời nhìn mình'],
  'Nô Bộc': ['bạn bè', 'bạn bè, đồng nghiệp, cấp dưới và các mối quan hệ xã hội'],
  'Quan Lộc': ['sự nghiệp', 'công việc, sự nghiệp, địa vị và cách làm việc'],
  'Điền Trạch': ['nhà cửa', 'nhà cửa, đất đai, tài sản tích lũy và tổ ấm'],
  'Phúc Đức': ['phúc đức', 'phúc phần, đời sống tinh thần, sự an vui nội tâm và tuổi thọ'],
  'Phụ Mẫu': ['cha mẹ', 'cha mẹ, bề trên, giấy tờ và học vấn ban đầu'],
};

// [từ khóa, mặt mạnh, điều cần lưu ý]
export const STAR_INFO = {
  'Tử Vi': ['đế tinh – quyền uy, phúc thọ', 'đàng hoàng, tự trọng, có khả năng lãnh đạo và được nể trọng', 'dễ tự cao, thích người khác nghe theo; thiếu người phò tá thì cô độc'],
  'Thiên Cơ': ['mưu trí – khéo léo, linh hoạt', 'thông minh, giỏi tính toán, lập kế hoạch, học nhanh', 'hay lo nghĩ, dễ thay đổi, đôi khi thiếu quyết đoán'],
  'Thái Dương': ['ánh sáng – danh tiếng, nhiệt tình', 'quang minh, rộng rãi, thích giúp người, có danh tiếng', 'nóng vội, dễ hao tổn vì người khác; chủ về cha, chồng, nam giới'],
  'Vũ Khúc': ['tài tinh – tiền bạc, quyết đoán', 'thực tế, quyết đoán, giỏi kiếm và quản lý tiền', 'cứng rắn, khô khan tình cảm, dễ cô khắc nếu gặp sát tinh'],
  'Thiên Đồng': ['phúc tinh – hiền hòa, hưởng thụ', 'hiền lành, lạc quan, dễ hòa hợp, biết hưởng phúc', 'thiếu ý chí phấn đấu, ngại khó, dễ thay đổi ý định'],
  'Liêm Trinh': ['tù tinh – nguyên tắc, mạnh mẽ', 'cương trực, có tài tổ chức, làm việc có kỷ luật', 'nóng nảy, dễ vướng thị phi; tình cảm hay trắc trở'],
  'Thiên Phủ': ['kho lộc – ổn định, chín chắn', 'điềm đạm, giỏi giữ của và quản lý, cuộc sống ổn định', 'bảo thủ, thận trọng quá mức, ngại thay đổi'],
  'Thái Âm': ['mặt trăng – dịu dàng, tích lũy', 'tinh tế, giàu cảm xúc, khéo tích lũy tài sản, nhà cửa', 'đa sầu, nhạy cảm; chủ về mẹ, vợ, nữ giới'],
  'Tham Lang': ['đa tài – giao tế, khát vọng', 'đa tài đa nghệ, giỏi giao tiếp, ham học hỏi, nhiều khát vọng', 'ham vui, dễ sa đà hưởng thụ, thiếu kiên định'],
  'Cự Môn': ['ám tinh – ngôn luận, phân tích', 'ăn nói sắc sảo, giỏi phân tích, hợp nghề dùng lời (luật, giáo dục, tư vấn, bán hàng)', 'dễ thị phi, khẩu thiệt, hay nghi ngờ'],
  'Thiên Tướng': ['ấn tinh – chính trực, phù trợ', 'chính trực, giữ chữ tín, thích giúp đỡ và hòa giải', 'dễ bị lợi dụng, hay ôm chuyện người khác'],
  'Thiên Lương': ['ấm tinh – che chở, nhân hậu', 'nhân hậu, đáng tin, hay che chở người khác; hợp nghề giáo, y, tư vấn', 'thích dạy bảo, bao đồng, đôi khi cô độc'],
  'Thất Sát': ['tướng tinh – dũng mãnh, độc lập', 'dám nghĩ dám làm, độc lập, quyết liệt, vượt khó giỏi', 'nóng nảy, liều lĩnh, cuộc đời nhiều thăng trầm'],
  'Phá Quân': ['hao tinh – đổi mới, tiên phong', 'tiên phong, phá cũ xây mới, can đảm thay đổi', 'bốc đồng, hao tán, khó yên ổn lâu một chỗ'],
};
export const AUX_INFO = {
  'Văn Xương': 'học vấn, văn chương, thi cử', 'Văn Khúc': 'tài ăn nói, nghệ thuật, khéo léo',
  'Tả Phù': 'có quý nhân, được người phò trợ', 'Hữu Bật': 'có quý nhân, được người giúp sức',
  'Thiên Khôi': 'quý nhân bề trên, cơ hội thăng tiến', 'Thiên Việt': 'quý nhân, được nâng đỡ đúng lúc',
  'Lộc Tồn': 'tài lộc ổn định, biết tích lũy', 'Thiên Mã': 'di chuyển, thay đổi, năng động',
  'Hóa Lộc': 'thêm tài lộc, mọi việc trơn tru', 'Hóa Quyền': 'có quyền, chủ động, được nghe theo', 'Hóa Khoa': 'danh tiếng, học hành, gặp nạn có người cứu', 'Hóa Kỵ': 'trở ngại, lo âu, thị phi',
  'Kình Dương': 'va chạm, cạnh tranh gay gắt', 'Đà La': 'trì trệ, chậm trễ, dây dưa',
  'Địa Không': 'hao hụt bất ngờ, ý tưởng khác người', 'Địa Kiếp': 'mất mát bất ngờ, nên thận trọng đầu tư',
  'Hỏa Tinh': 'nóng nảy, biến động nhanh', 'Linh Tinh': 'bất an âm ỉ, biến động bất ngờ',
  'Hồng Loan': 'tình duyên, hỷ sự', 'Thiên Hỷ': 'tin vui, hỷ sự', 'Đào Hoa': 'duyên dáng, có sức hút',
  'Thiên Khốc': 'buồn phiền, lo nghĩ', 'Thiên Hư': 'hư hao, lo âu vô cớ',
};

const join = (a) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} và ${a.at(-1)}`);
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

// Luận giải một cung (đoạn văn ngắn, viết theo kiểu chiêm nghiệm, không phán tuyệt đối).
export function readPalace(chart, c) {
  const [topic, desc] = CUNG_INFO[c.name];
  const out = [];
  let stars = c.main;
  let borrowed = false;
  if (!stars.length) { stars = opposite(chart, c).main; borrowed = true; }
  out.push(`Cung ${c.name} (${CAN[c.can]} ${CHI[c.chi]}) nói về ${desc}.`);
  if (borrowed) out.push(`Cung này vô chính diệu (không có chính tinh) nên mượn sao cung đối diện ${opposite(chart, c).name}: ${join(stars)}; việc ${topic} hay thay đổi theo hoàn cảnh, cần chủ động vun đắp.`);
  for (const s of stars) {
    const [kw, good, warn] = STAR_INFO[s];
    out.push(`${s} (${kw}): ${good}. Lưu ý: ${warn}.`);
  }
  if (c.good.length) out.push(`Được ${join(c.good)} hỗ trợ — ${join(c.good.map((s) => AUX_INFO[s]).filter(Boolean).slice(0, 3))}.`);
  if (c.bad.length) out.push(`Gặp ${join(c.bad)}: ${join(c.bad.map((s) => AUX_INFO[s]).filter(Boolean).slice(0, 3))} — nên bình tĩnh, cẩn trọng trong chuyện ${topic}.`);
  if (c.other.includes('Đào Hoa')) out.push('Có Đào Hoa: duyên dáng, dễ được yêu mến.');
  if (c.tags.includes('Triệt') || c.tags.includes('Tuần')) out.push(`Có ${c.tags.filter((t) => t !== 'Thân').join(', ')}: lúc đầu hay trắc trở, càng về sau càng ổn; điều xấu cũng giảm bớt.`);
  if (c.tags.includes('Thân')) out.push('Cung Thân cư ở đây: nửa sau cuộc đời (khoảng sau 30 tuổi) lĩnh vực này càng quan trọng với bạn.');
  if (c.ts) out.push(`Vòng Tràng sinh: ${c.ts}.`);
  return out;
}

export function overview(chart) {
  const m = palaceOf(chart, 'Mệnh');
  const name = chart.p.name || 'Bạn';
  const ban = chart.banMenh;
  const lines = [
    `${name} sinh năm ${CAN[chart.b.yc]} ${CHI[chart.b.yk]} (âm lịch ngày ${chart.b.ld}/${chart.b.lm}${chart.b.leap ? ' nhuận' : ''}/${chart.b.ly}), ${chart.duong ? 'Dương' : 'Âm'} ${chart.male ? 'Nam' : 'Nữ'}.`,
    `Bản mệnh ${ban} (${NAP_AM_NGHIA[ban]}) – hành ${hanhOf(ban)}. Cục: ${chart.cucName}. ${hanhRelation(hanhOf(ban), chart.cucName.split(' ')[0])}`,
    `Cung Mệnh an tại ${CHI[m.chi]}${m.main.length ? ` có ${join(m.main)}` : ' (vô chính diệu)'}; cung Thân cư ${palaceAt(chart, chart.than).name}.`,
  ];
  if (!chart.knownHour) lines.push('⚠️ Chưa có giờ sinh nên lá số tạm lập theo giờ Ngọ; vị trí Mệnh và nhiều sao có thể khác. Nhập giờ sinh để chính xác hơn.');
  return lines;
}
const palaceAt = (chart, k) => chart.palaces[k];
const SINH = { Kim: 'Thủy', Thủy: 'Mộc', Mộc: 'Hỏa', Hỏa: 'Thổ', Thổ: 'Kim' };
const KHAC = { Kim: 'Mộc', Mộc: 'Thổ', Thổ: 'Thủy', Thủy: 'Hỏa', Hỏa: 'Kim' };
export function hanhRelation(menh, cuc) {
  if (menh === cuc) return 'Mệnh và Cục cùng hành: vững vàng, bản thân và hoàn cảnh hòa hợp.';
  if (SINH[cuc] === menh) return 'Cục sinh Mệnh: hoàn cảnh nâng đỡ bản thân, thuận lợi.';
  if (SINH[menh] === cuc) return 'Mệnh sinh Cục: bản thân phải nỗ lực, cho đi nhiều mới gặt hái.';
  if (KHAC[cuc] === menh) return 'Cục khắc Mệnh: hoàn cảnh thử thách, cần bền chí; càng rèn luyện càng vững.';
  return 'Mệnh khắc Cục: bản thân làm chủ được hoàn cảnh nhưng hay vất vả.';
}
export { SINH, KHAC };

// ---- vận hạn năm ----
export function readYear(chart, year) {
  const F = yearFortune(chart, year);
  const lines = [];
  lines.push(`Năm ${year} (${CAN[F.yc]} ${CHI[F.yk]}): ${F.age} tuổi âm.`);
  if (F.dv) {
    const [t, d] = CUNG_INFO[F.dv.name];
    lines.push(`Đại vận 10 năm (${F.dv.dv[0]}–${F.dv.dv[1]} tuổi) đi qua cung ${F.dv.name}${F.dv.main.length ? ` có ${join(F.dv.main)}` : ''}: giai đoạn này chuyện ${t} nổi bật — ${d}.`);
  }
  const [tt] = CUNG_INFO[F.tieuHan.name];
  lines.push(`Tiểu hạn năm nay tại cung ${F.tieuHan.name}${F.tieuHan.main.length ? ` (${join(F.tieuHan.main)})` : ''}: năm nay để tâm nhiều tới chuyện ${tt}. ${toneText(palaceScore(F.tieuHan))}`);
  lines.push(`Lưu Thái Tuế ở cung ${F.thaiTue.name}: chuyện ${CUNG_INFO[F.thaiTue.name][0]} là tâm điểm của năm, dễ có thay đổi, dễ được chú ý.`);
  for (const { hoa, star, palace } of F.luuHoa) {
    if (!palace) continue;
    const topic = CUNG_INFO[palace.name][0];
    lines.push({
      'Hóa Lộc': `Lưu Hóa Lộc (${star}) vào ${palace.name}: tài lộc, cơ hội đến từ chuyện ${topic}.`,
      'Hóa Quyền': `Lưu Hóa Quyền (${star}) vào ${palace.name}: có tiếng nói, nắm quyền chủ động về ${topic}.`,
      'Hóa Khoa': `Lưu Hóa Khoa (${star}) vào ${palace.name}: được ghi nhận, có quý nhân về ${topic}.`,
      'Hóa Kỵ': `Lưu Hóa Kỵ (${star}) vào ${palace.name}: dễ vướng mắc, lo nghĩ về ${topic} — nên nhẫn nại, nói năng mềm mỏng.`,
    }[hoa]);
  }
  const warn = [];
  if (F.rel) warn.push(F.rel);
  if (F.tamTai) warn.push('Năm Tam tai: nên cẩn trọng việc lớn, đi lại, tiền bạc');
  if (F.kimLau) warn.push('Phạm Kim lâu (theo dân gian, người ta thường tránh cưới hỏi/xây nhà năm này)');
  warn.push(`Sao chiếu mệnh: ${F.saoHan}${SAO_HAN[F.saoHan] ? ` — ${SAO_HAN[F.saoHan]}` : ''}`);
  lines.push(`Lưu ý trong năm: ${warn.join('; ')}.`);
  return { F, lines };
}
export const SAO_HAN = {
  'La Hầu': 'chủ khẩu thiệt, giấy tờ, nên giữ lời ăn tiếng nói', 'Thổ Tú': 'hay gặp trở ngại nhỏ, tiểu nhân', 'Thủy Diệu': 'tài lộc khá, nhưng cẩn thận sông nước, lời nói',
  'Thái Bạch': 'hao tài, nên tiết kiệm, tránh đầu tư liều', 'Thái Dương': 'sao tốt, nhiều may mắn (nhất là nam giới)', 'Vân Hán': 'dễ nóng nảy, kiện tụng nhỏ, giữ hòa khí',
  'Kế Đô': 'buồn phiền, lo âu (nhất là nữ giới), nên giữ tâm an', 'Thái Âm': 'sao tốt, tài lộc, hỷ sự (nhất là nữ giới)', 'Mộc Đức': 'sao tốt, bình an, hòa thuận',
};
function toneText(s) {
  if (s >= 1.5) return 'Cung hạn khá sáng sủa: thuận lợi để tiến tới.';
  if (s >= 0.3) return 'Cung hạn bình hòa: làm chắc, đi đều là ổn.';
  return 'Cung hạn có nhiều sao xấu: giữ bình tĩnh, chậm mà chắc, tránh mạo hiểm.';
}

// Lưu nguyệt (12 tháng âm lịch của năm).
export function readMonths(chart, year) {
  const F = yearFortune(chart, year);
  const kyPalace = F.luuHoa.find((x) => x.hoa === 'Hóa Kỵ')?.palace;
  const locPalace = F.luuHoa.find((x) => x.hoa === 'Hóa Lộc')?.palace;
  return F.months.map((c, i) => {
    const s = palaceScore(c, c === locPalace ? 1 : 0, c === kyPalace ? 1 : 0);
    const tone = s >= 1.5 ? 'good' : s >= 0.3 ? 'ok' : 'bad';
    const topic = CUNG_INFO[c.name][0];
    const text = tone === 'good' ? `Tháng thuận lợi, nhất là chuyện ${topic}.` : tone === 'ok' ? `Tháng bình ổn; tập trung vào chuyện ${topic}.` : `Tháng cần thận trọng chuyện ${topic}; nhường nhịn, tránh quyết định vội.`;
    return { month: i + 1, c, tone, text, stars: [...c.main, ...c.good.filter((x) => x.startsWith('Hóa') || x === 'Lộc Tồn'), ...c.bad.slice(0, 2)] };
  });
}

// Bản tóm tắt lá số dạng chữ — dùng để nhờ AI luận giải sâu hơn.
export function chartText(chart, year) {
  const P = chart.palaces;
  const rows = P.map((c) => `- ${c.name} (${CAN[c.can]} ${CHI[c.chi]})${c.tags.length ? ` [${c.tags.join(', ')}]` : ''}: chính tinh ${c.main.join(', ') || 'vô chính diệu'}; phụ tinh ${[...c.good, ...c.bad, ...c.other].join(', ') || '—'}; Tràng sinh: ${c.ts}; đại vận ${c.dv[0]}–${c.dv[1]} tuổi`);
  const F = yearFortune(chart, year);
  return [
    `Đương số: ${chart.p.name || 'không tên'}, ${chart.male ? 'nam' : 'nữ'}, sinh dương lịch ${chart.p.date.split('-').reverse().join('/')}${chart.knownHour ? `, giờ ${CHI[chart.b.hourChi]}` : ' (không rõ giờ, tạm giờ Ngọ)'}.`,
    `Âm lịch: ${chart.b.ld}/${chart.b.lm}${chart.b.leap ? ' nhuận' : ''} năm ${CAN[chart.b.yc]} ${CHI[chart.b.yk]}. ${chart.duong ? 'Dương' : 'Âm'} ${chart.male ? 'Nam' : 'Nữ'}. Bản mệnh ${chart.banMenh}. ${chart.cucName}. Mệnh tại ${CHI[chart.menh]}, Thân tại ${CHI[chart.than]}.`,
    'Các cung:', ...rows,
    `Năm xem ${year} (${CAN[F.yc]} ${CHI[F.yk]}), ${F.age} tuổi âm: đại vận tại ${F.dv?.name ?? '?'}, tiểu hạn tại ${F.tieuHan.name}, lưu Thái Tuế tại ${F.thaiTue.name}; lưu tứ hóa: ${F.luuHoa.map((x) => `${x.hoa} ${x.star}→${x.palace?.name ?? '?'}`).join(', ')}; sao hạn ${F.saoHan}${F.tamTai ? ', năm Tam tai' : ''}.`,
    `Lưu nguyệt (tháng âm): ${F.months.map((c, i) => `T${i + 1}→${c.name}`).join(', ')}.`,
  ].join('\n');
}
export { lower };
