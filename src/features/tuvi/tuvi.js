// P56: lập lá số Tử Vi Đẩu Số (theo cách an sao phổ biến ở Việt Nam): 12 cung, cục, 14 chính tinh, phụ tinh chính,
// tứ hóa, vòng Tràng sinh, Tuần/Triệt, đại vận, tiểu hạn, lưu niên, lưu nguyệt.
import { solar2lunar, jdFromDate, jdToDate, CAN, CHI, napAm, hanhOf, yearCan, yearChi } from './lunar.js';

export const CUNG = ['Mệnh', 'Huynh Đệ', 'Phu Thê', 'Tử Tức', 'Tài Bạch', 'Tật Ách', 'Thiên Di', 'Nô Bộc', 'Quan Lộc', 'Điền Trạch', 'Phúc Đức', 'Phụ Mẫu'];
const CUC = { Thủy: 2, Mộc: 3, Kim: 4, Thổ: 5, Hỏa: 6 };
export const CUC_NAME = { 2: 'Thủy nhị cục', 3: 'Mộc tam cục', 4: 'Kim tứ cục', 5: 'Thổ ngũ cục', 6: 'Hỏa lục cục' };
const TRANG_SINH = ['Tràng Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng', 'Suy', 'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng'];
const m12 = (n) => ((n % 12) + 12) % 12;

export const MAIN = ['Tử Vi', 'Thiên Cơ', 'Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Liêm Trinh', 'Thiên Phủ', 'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương', 'Thất Sát', 'Phá Quân'];
export const STAR_HANH = { 'Tử Vi': 'Thổ', 'Thiên Cơ': 'Mộc', 'Thái Dương': 'Hỏa', 'Vũ Khúc': 'Kim', 'Thiên Đồng': 'Thủy', 'Liêm Trinh': 'Hỏa', 'Thiên Phủ': 'Thổ', 'Thái Âm': 'Thủy', 'Tham Lang': 'Thủy', 'Cự Môn': 'Thủy', 'Thiên Tướng': 'Thủy', 'Thiên Lương': 'Thổ', 'Thất Sát': 'Kim', 'Phá Quân': 'Thủy' };
export const GOOD = new Set(['Văn Xương', 'Văn Khúc', 'Tả Phù', 'Hữu Bật', 'Thiên Khôi', 'Thiên Việt', 'Lộc Tồn', 'Thiên Mã', 'Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hồng Loan', 'Thiên Hỷ']);
export const BAD = new Set(['Kình Dương', 'Đà La', 'Địa Không', 'Địa Kiếp', 'Hỏa Tinh', 'Linh Tinh', 'Hóa Kỵ', 'Thiên Khốc', 'Thiên Hư']);
// Tứ hóa theo can năm: [Lộc, Quyền, Khoa, Kỵ]
const TU_HOA = [
  ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'], ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'], ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'],
  ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'], ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'], ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],
  ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'], ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'], ['Thiên Lương', 'Tử Vi', 'Thiên Phủ', 'Vũ Khúc'],
  ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],
];
export const HOA = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'];
const LOC_TON = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
const KHOI = [1, 0, 11, 11, 1, 0, 6, 6, 3, 3];
const VIET = [7, 8, 9, 9, 7, 8, 2, 2, 5, 5];
const TRIET = [[8, 9], [6, 7], [4, 5], [2, 3], [0, 1]];
const group3 = (k) => [[8, 0, 4], [2, 6, 10], [5, 9, 1], [11, 3, 7]].findIndex((g) => g.includes(k)); // Thân Tý Thìn | Dần Ngọ Tuất | Tị Dậu Sửu | Hợi Mão Mùi
const MA = [2, 8, 11, 5]; const DAO = [9, 3, 6, 0];

// Ngày giờ sinh → thông tin âm lịch (giờ Tý muộn 23h tính sang ngày hôm sau).
export function birthInfo(p) {
  let [y, m, d] = p.date.split('-').map(Number);
  const hour = p.hour == null || p.hour === '' ? null : +p.hour;
  if (hour != null && hour >= 23) [d, m, y] = jdToDate(jdFromDate(d, m, y) + 1);
  const [ld, lm, ly, leap] = solar2lunar(d, m, y);
  const hourChi = hour == null ? null : Math.floor((hour + 1) / 2) % 12;
  return { ld, lm, ly, leap, hourChi, yc: yearCan(ly), yk: yearChi(ly) };
}

export function makeChart(p) {
  const b = birthInfo(p);
  const { ld, lm, yc, yk } = b;
  const h = b.hourChi ?? 6; // không rõ giờ: tạm lấy giờ Ngọ
  const male = p.gender !== 'nu';
  const duong = yc % 2 === 0;
  const thuan = duong === male; // Dương nam / Âm nữ đi thuận
  const menh = m12(2 + (lm - 1) - h);
  const than = m12(2 + (lm - 1) + h);
  const canDan = ((yc % 5) * 2 + 2) % 10;
  const canOf = (k) => (canDan + m12(k - 2)) % 10;
  const cucHanh = hanhOf(napAm(canOf(menh), menh));
  const cuc = CUC[cucHanh];
  const P = Array.from({ length: 12 }, (_, k) => ({ chi: k, can: canOf(k), name: '', main: [], good: [], bad: [], other: [], hoa: {}, tags: [] }));
  for (let i = 0; i < 12; i += 1) P[m12(menh - i)].name = CUNG[i];
  P[than].tags.push('Thân');
  const add = (k, star) => {
    const c = P[m12(k)];
    if (MAIN.includes(star)) c.main.push(star); else if (GOOD.has(star)) c.good.push(star); else if (BAD.has(star)) c.bad.push(star); else c.other.push(star);
  };
  // Tử Vi
  let x = 0; while ((ld + x) % cuc) x += 1;
  const q = (ld + x) / cuc;
  const z = m12(2 + q - 1 + (x % 2 ? -x : x));
  [['Tử Vi', 0], ['Thiên Cơ', -1], ['Thái Dương', -3], ['Vũ Khúc', -4], ['Thiên Đồng', -5], ['Liêm Trinh', -8]].forEach(([s, o]) => add(z + o, s));
  const f = m12(4 - z);
  [['Thiên Phủ', 0], ['Thái Âm', 1], ['Tham Lang', 2], ['Cự Môn', 3], ['Thiên Tướng', 4], ['Thiên Lương', 5], ['Thất Sát', 6], ['Phá Quân', 10]].forEach(([s, o]) => add(f + o, s));
  // phụ tinh
  add(10 - h, 'Văn Xương'); add(4 + h, 'Văn Khúc');
  add(4 + lm - 1, 'Tả Phù'); add(10 - (lm - 1), 'Hữu Bật');
  add(11 - h, 'Địa Không'); add(11 + h, 'Địa Kiếp');
  const loc = LOC_TON[yc]; add(loc, 'Lộc Tồn'); add(loc + 1, 'Kình Dương'); add(loc - 1, 'Đà La');
  add(KHOI[yc], 'Thiên Khôi'); add(VIET[yc], 'Thiên Việt');
  const g = group3(yk);
  add(MA[g], 'Thiên Mã'); add(DAO[g], 'Đào Hoa');
  add(3 - yk, 'Hồng Loan'); add(3 - yk + 6, 'Thiên Hỷ');
  add(6 - yk, 'Thiên Khốc'); add(6 + yk, 'Thiên Hư');
  // Hỏa / Linh: khởi theo tam hợp tuổi, đếm giờ; Dương nam Âm nữ: Hỏa thuận Linh nghịch, ngược lại thì đảo.
  const [hs, ls] = [[2, 10], [1, 3], [3, 10], [9, 10]][g];
  add(thuan ? hs + h : hs - h, 'Hỏa Tinh'); add(thuan ? ls - h : ls + h, 'Linh Tinh');
  // Tứ hóa
  TU_HOA[yc].forEach((s, i) => { const c = P.find((pp) => [...pp.main, ...pp.good].includes(s)); if (c) { c.hoa[s] = HOA[i]; add(c.chi, HOA[i]); } });
  // Tràng sinh
  const ts = { Thủy: 8, Thổ: 8, Mộc: 11, Kim: 5, Hỏa: 2 }[cucHanh];
  TRANG_SINH.forEach((n, i) => { P[m12(thuan ? ts + i : ts - i)].ts = n; });
  // Tuần / Triệt
  TRIET[yc % 5].forEach((k) => P[k].tags.push('Triệt'));
  const n60 = (() => { for (let n = 0; n < 60; n += 1) if (n % 10 === yc && n % 12 === yk) return n; return 0; })();
  const tuanStart = (n60 - (n60 % 10)) % 12;
  [m12(tuanStart + 10), m12(tuanStart + 11)].forEach((k) => P[k].tags.push('Tuần'));
  // Đại vận
  for (let i = 0; i < 12; i += 1) { const k = m12(menh + (thuan ? i : -i)); P[k].dv = [cuc + 10 * i, cuc + 10 * i + 9]; }
  return { p, b, male, duong, thuan, menh, than, cuc, cucName: CUC_NAME[cuc], banMenh: napAm(yc, yk), palaces: P, knownHour: b.hourChi != null, menhChu: null };
}

export const tuoiAm = (chart, year) => year - chart.b.ly + 1;
export const palaceOf = (chart, name) => chart.palaces.find((c) => c.name === name);
export const opposite = (chart, c) => chart.palaces[m12(c.chi + 6)];

// Vận hạn một năm dương lịch (tính theo năm âm lịch cùng số).
export function yearFortune(chart, year) {
  const age = tuoiAm(chart, year);
  const yc = yearCan(year); const yk = yearChi(year);
  const P = chart.palaces;
  const dv = P.find((c) => c.dv && age >= c.dv[0] && age <= c.dv[1]) ?? null;
  const thStart = [10, 4, 7, 1][group3(chart.b.yk)];
  const tieuHan = P[m12(thStart + (chart.male ? 1 : -1) * (yk - chart.b.yk))];
  const thaiTue = P[yk];
  const luuHoa = TU_HOA[yc].map((s, i) => ({ hoa: HOA[i], star: s, palace: P.find((c) => [...c.main, ...c.good].includes(s)) ?? null }));
  const loc = LOC_TON[yc];
  const luu = { 'Lưu Lộc Tồn': P[loc], 'Lưu Kình Dương': P[m12(loc + 1)], 'Lưu Đà La': P[m12(loc - 1)], 'Lưu Thiên Mã': P[MA[group3(yk)]] };
  // Đẩu quân: từ cung Thái Tuế đếm nghịch đến tháng sinh, rồi thuận đến giờ sinh → cung tháng Giêng
  const dauQuan = m12(yk - (chart.b.lm - 1) + (chart.b.hourChi ?? 6));
  const months = Array.from({ length: 12 }, (_, i) => P[m12(dauQuan + i)]);
  // Thái tuế với tuổi
  const d = m12(yk - chart.b.yk);
  const rel = d === 0 ? 'Năm tuổi (Thái Tuế trùng tuổi)' : d === 6 ? 'Xung Thái Tuế' : [4, 8].includes(d) ? 'Tam hợp Thái Tuế (thuận lợi)' : null;
  const tamTai = [[2, 3, 4], [8, 9, 10], [11, 0, 1], [5, 6, 7]][group3(chart.b.yk)].includes(yk);
  const kimLau = [1, 3, 6, 8].includes(age % 9);
  const SAO_NAM = ['Mộc Đức', 'La Hầu', 'Thổ Tú', 'Thủy Diệu', 'Thái Bạch', 'Thái Dương', 'Vân Hán', 'Kế Đô', 'Thái Âm'];
  const SAO_NU = ['Thủy Diệu', 'Kế Đô', 'Vân Hán', 'Mộc Đức', 'Thái Âm', 'Thổ Tú', 'La Hầu', 'Thái Dương', 'Thái Bạch'];
  const saoHan = (chart.male ? SAO_NAM : SAO_NU)[age % 9];
  return { year, age, yc, yk, dv, tieuHan, thaiTue, luuHoa, luu, months, rel, tamTai, kimLau, saoHan };
}

// Điểm sáng/tối đơn giản của một cung (để tô màu tháng / gợi ý).
const KIND = { 'Tử Vi': 1, 'Thiên Phủ': 1, 'Thái Dương': 0.8, 'Thái Âm': 0.8, 'Thiên Đồng': 0.6, 'Thiên Lương': 0.8, 'Thiên Tướng': 0.7, 'Vũ Khúc': 0.5, 'Thiên Cơ': 0.5 };
export function palaceScore(c, extraGood = 0, extraBad = 0) {
  let s = c.main.reduce((a, st) => a + (KIND[st] ?? 0), 0);
  s += c.good.length * 0.8 - c.bad.length * 0.9 + extraGood - extraBad;
  if (c.good.includes('Hóa Lộc')) s += 0.7;
  if (c.bad.includes('Hóa Kỵ')) s -= 0.6;
  if (c.tags.includes('Triệt') || c.tags.includes('Tuần')) s *= 0.7;
  return s;
}
export { CAN, CHI };
