// P56: Bát tự (tứ trụ, ngũ hành), Thần số học (Pythagoras), xem hợp tuổi vợ chồng.
import { fourPillars, CAN, CHI, CAN_HANH, CHI_HANH, napAm, hanhOf, CON_GIAP } from './lunar.js';
import { SINH, KHAC } from './tuvi-text.js';
import { birthInfo } from './tuvi.js';

export const HANH_INFO = {
  Kim: { color: 'trắng, xám, ánh kim', dir: 'Tây, Tây Bắc', trait: 'quyết đoán, nguyên tắc, trọng nghĩa', job: 'tài chính, kỹ thuật, luật, quản lý' },
  Mộc: { color: 'xanh lá', dir: 'Đông, Đông Nam', trait: 'nhân hậu, sáng tạo, phát triển', job: 'giáo dục, thiết kế, viết lách, nông lâm, y dược' },
  Thủy: { color: 'đen, xanh dương', dir: 'Bắc', trait: 'thông minh, linh hoạt, giao tiếp', job: 'truyền thông, thương mại, du lịch, logistics' },
  Hỏa: { color: 'đỏ, hồng, cam, tím', dir: 'Nam', trait: 'nhiệt huyết, lễ nghĩa, nổi bật', job: 'marketing, nghệ thuật, ẩm thực, năng lượng' },
  Thổ: { color: 'vàng, nâu, be', dir: 'Trung tâm, Đông Bắc, Tây Nam', trait: 'đáng tin, kiên nhẫn, chăm lo', job: 'bất động sản, xây dựng, nhân sự, nông nghiệp' },
};
const ORDER = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'];
const thapThan = (dm, other) => {
  const a = CAN_HANH[dm]; const b = CAN_HANH[other]; const same = dm % 2 === other % 2;
  if (a === b) return same ? 'Tỷ Kiên' : 'Kiếp Tài';
  if (SINH[a] === b) return same ? 'Thực Thần' : 'Thương Quan';
  if (KHAC[a] === b) return same ? 'Thiên Tài' : 'Chính Tài';
  if (KHAC[b] === a) return same ? 'Thất Sát' : 'Chính Quan';
  return same ? 'Thiên Ấn' : 'Chính Ấn';
};

export function baTu(p) {
  const [y, m, d] = p.date.split('-').map(Number);
  const hour = p.hour == null || p.hour === '' ? null : +p.hour;
  const pillars = fourPillars(d, m, y, hour);
  const count = Object.fromEntries(ORDER.map((k) => [k, 0]));
  pillars.forEach(([c, k]) => { count[CAN_HANH[c]] += 1; count[CHI_HANH[k]] += 1; });
  const dm = pillars[2][0];
  const me = CAN_HANH[dm];
  const mother = Object.keys(SINH).find((k) => SINH[k] === me);
  const support = count[me] + count[mother];
  const total = pillars.length * 2;
  const strong = support > total / 2;
  // Gợi ý cân bằng: thân vượng → hành mình sinh ra / mình khắc; thân nhược → hành sinh mình / cùng hành.
  const useful = strong ? [SINH[me], KHAC[me]] : [mother, me];
  const missing = ORDER.filter((k) => !count[k]);
  return {
    pillars: pillars.map(([c, k], i) => ({ label: ['Năm', 'Tháng', 'Ngày', 'Giờ'][i], can: CAN[c], chi: CHI[k], hanh: `${CAN_HANH[c]} / ${CHI_HANH[k]}`, tt: i === 2 ? 'Nhật chủ' : thapThan(dm, c) })),
    count, me, dmName: CAN[dm], strong, useful, missing, knownHour: hour != null,
  };
}

// ---- Thần số học ----
const reduce = (n, keep = true) => { while (n > 9 && !(keep && [11, 22, 33].includes(n))) n = String(n).split('').reduce((a, b) => a + +b, 0); return n; };
const digits = (s) => s.replace(/\D/g, '').split('').reduce((a, b) => a + +b, 0);
const plain = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toUpperCase().replace(/[^A-Z]/g, '');
const letterVal = (ch) => ((ch.charCodeAt(0) - 65) % 9) + 1;
export const NUM_INFO = {
  1: ['Người tiên phong', 'độc lập, chủ động, có ý chí lãnh đạo', 'học cách lắng nghe, bớt cái tôi'],
  2: ['Người hòa giải', 'tinh tế, hợp tác, giàu trực giác, biết quan tâm', 'tự tin hơn, bớt nhạy cảm quá mức'],
  3: ['Người truyền cảm hứng', 'vui vẻ, sáng tạo, giỏi diễn đạt', 'tập trung, kỷ luật, đừng phân tán'],
  4: ['Người xây nền', 'chăm chỉ, ngăn nắp, đáng tin, thực tế', 'linh hoạt hơn, cho phép mình nghỉ ngơi'],
  5: ['Người tự do', 'năng động, thích trải nghiệm, thích nghi nhanh', 'kiên định, có trách nhiệm với lựa chọn'],
  6: ['Người chăm sóc', 'yêu thương, trách nhiệm, hướng về gia đình', 'đừng ôm đồm, biết chăm cho chính mình'],
  7: ['Người tìm chân lý', 'sâu sắc, thích nghiên cứu, đời sống tinh thần phong phú', 'mở lòng, tin người hơn'],
  8: ['Người làm chủ', 'tham vọng, giỏi quản lý, có duyên với tiền bạc', 'cân bằng vật chất và tình cảm'],
  9: ['Người nhân ái', 'bao dung, lý tưởng, muốn giúp đời', 'biết buông bỏ, đặt ranh giới'],
  11: ['Số chủ đạo 11 — người soi đường', 'trực giác mạnh, truyền cảm hứng tinh thần', 'giữ cân bằng cảm xúc'],
  22: ['Số chủ đạo 22 — kiến trúc sư', 'biến ước mơ lớn thành hiện thực', 'tránh áp lực quá sức'],
  33: ['Số chủ đạo 33 — người thầy', 'yêu thương vô điều kiện, chữa lành', 'đừng hy sinh quên bản thân'],
};
export const PERSONAL_YEAR = {
  1: 'năm khởi đầu: gieo hạt, bắt đầu việc mới', 2: 'năm kiên nhẫn, hợp tác, vun đắp quan hệ', 3: 'năm sáng tạo, giao lưu, thể hiện bản thân',
  4: 'năm xây nền: làm việc chăm chỉ, kỷ luật', 5: 'năm thay đổi, trải nghiệm, đi lại', 6: 'năm gia đình, trách nhiệm, yêu thương',
  7: 'năm lắng lại: học hỏi, chiêm nghiệm, chăm sóc nội tâm', 8: 'năm gặt hái: tiền bạc, sự nghiệp, thành tựu', 9: 'năm khép lại: buông bỏ, hoàn tất, chuẩn bị chu kỳ mới',
};
export function numerology(p, year) {
  const [y, m, d] = p.date.split('-');
  const life = reduce(digits(`${d}${m}${y}`)); // cộng tất cả chữ số ngày sinh (cách phổ biến ở Việt Nam), giữ số 11/22/33
  const name = plain(p.fullName || p.name || '');
  const vowels = [...name].filter((c) => 'AEIOUY'.includes(c));
  const out = { life, birthDay: reduce(+d), personalYear: reduce(reduce(digits(d)) + reduce(digits(m)) + reduce(digits(String(year))), false) };
  if (name) {
    out.expression = reduce([...name].reduce((a, c) => a + letterVal(c), 0));
    out.soul = reduce(vowels.reduce((a, c) => a + letterVal(c), 0));
    out.personality = reduce([...name].filter((c) => !'AEIOUY'.includes(c)).reduce((a, c) => a + letterVal(c), 0));
  }
  return out;
}

// ---- hợp tuổi vợ chồng ----
const TAM_HOP = [[8, 0, 4], [2, 6, 10], [5, 9, 1], [11, 3, 7]];
const LUC_HOP = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
const LUC_HAI = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
const CAN_HOP = [[0, 5], [1, 6], [2, 7], [3, 8], [4, 9]];
const pair = (list, a, b) => list.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
export function compat(a, b) {
  const A = birthInfo(a); const B = birthInfo(b);
  const items = [];
  let score = 5;
  const ma = hanhOf(napAm(A.yc, A.yk)); const mb = hanhOf(napAm(B.yc, B.yk));
  if (ma === mb) { items.push(['ok', `Mệnh: cùng hành ${ma} (${napAm(A.yc, A.yk)} – ${napAm(B.yc, B.yk)}) — bình hòa, hiểu nhau.`]); score += 1; }
  else if (SINH[ma] === mb || SINH[mb] === ma) { items.push(['good', `Mệnh: ${ma} và ${mb} tương sinh — nâng đỡ nhau.`]); score += 2; }
  else { items.push(['bad', `Mệnh: ${ma} và ${mb} tương khắc — cần nhường nhịn, bù trừ cho nhau.`]); score -= 1; }
  if (TAM_HOP.some((g) => g.includes(A.yk) && g.includes(B.yk)) && A.yk !== B.yk) { items.push(['good', `Địa chi: ${CHI[A.yk]} – ${CHI[B.yk]} tam hợp — cùng chí hướng.`]); score += 2; }
  else if (pair(LUC_HOP, A.yk, B.yk)) { items.push(['good', `Địa chi: ${CHI[A.yk]} – ${CHI[B.yk]} lục hợp — gắn bó, hòa hợp.`]); score += 2; }
  else if ((A.yk - B.yk + 12) % 12 === 6) { items.push(['bad', `Địa chi: ${CHI[A.yk]} – ${CHI[B.yk]} lục xung — tính cách trái ngược, dễ tranh cãi; cần lắng nghe.`]); score -= 2; }
  else if (pair(LUC_HAI, A.yk, B.yk)) { items.push(['bad', `Địa chi: ${CHI[A.yk]} – ${CHI[B.yk]} lục hại — hay hiểu lầm nhỏ.`]); score -= 1; }
  else items.push(['ok', `Địa chi: ${CHI[A.yk]} – ${CHI[B.yk]} bình thường.`]);
  if (pair(CAN_HOP, A.yc, B.yc)) { items.push(['good', `Thiên can: ${CAN[A.yc]} – ${CAN[B.yc]} tương hợp.`]); score += 1; }
  else if ([4, 6].includes((A.yc - B.yc + 10) % 10)) { items.push(['bad', `Thiên can: ${CAN[A.yc]} – ${CAN[B.yc]} tương phá.`]); score -= 1; }
  else items.push(['ok', `Thiên can: ${CAN[A.yc]} – ${CAN[B.yc]} bình hòa.`]);
  const la = numerology(a, 2000).life; const lb = numerology(b, 2000).life;
  items.push(['ok', `Thần số học: số chủ đạo ${la} và ${lb} — ${NUM_INFO[la]?.[0] ?? ''} & ${NUM_INFO[lb]?.[0] ?? ''}.`]);
  return { score: Math.max(1, Math.min(10, score)), items, ga: CON_GIAP[A.yk], gb: CON_GIAP[B.yk] };
}
