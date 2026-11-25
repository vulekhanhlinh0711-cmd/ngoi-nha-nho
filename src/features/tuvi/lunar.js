// P56: lịch âm Việt Nam (thuật toán thiên văn của Hồ Ngọc Đức, múi giờ +7), can chi, tiết khí, nạp âm.
const TZ = 7;
const PI = Math.PI;
const INT = Math.floor;

export function jdFromDate(dd, mm, yy) {
  const a = INT((14 - mm) / 12); const y = yy + 4800 - a; const m = mm + 12 * a - 3;
  let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
  if (jd < 2299161) jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
  return jd;
}
export function jdToDate(jd) {
  let a; let b; let c;
  if (jd > 2299160) { a = jd + 32044; b = INT((4 * a + 3) / 146097); c = a - INT((b * 146097) / 4); } else { b = 0; c = jd + 32082; }
  const d = INT((4 * c + 3) / 1461); const e = c - INT((1461 * d) / 4); const m = INT((5 * e + 2) / 153);
  return [e - INT((153 * m + 2) / 5) + 1, m + 3 - 12 * INT(m / 10), b * 100 + d - 4800 + INT(m / 10)];
}
function newMoon(k) {
  const T = k / 1236.85; const T2 = T * T; const T3 = T2 * T; const dr = PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 -= 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const deltat = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return Jd1 + C1 - deltat;
}
// Kinh độ mặt trời (độ, 0–360) tại ngày Julius jdn (UT).
export function sunLongitudeDeg(jdn) {
  const T = (jdn - 2451545.0) / 36525; const T2 = T * T; const dr = PI / 180;
  const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
  let L = L0 + DL;
  L -= 360 * INT(L / 360);
  return L;
}
const newMoonDay = (k) => INT(newMoon(k) + 0.5 + TZ / 24);
const sunLong = (jdn) => INT(sunLongitudeDeg(jdn - 0.5 - TZ / 24) / 30);
function lunarMonth11(yy) {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = INT(off / 29.530588853);
  let nm = newMoonDay(k);
  if (sunLong(nm) >= 9) nm = newMoonDay(k - 1);
  return nm;
}
function leapMonthOffset(a11) {
  const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last; let i = 1; let arc = sunLong(newMoonDay(k + i));
  do { last = arc; i += 1; arc = sunLong(newMoonDay(k + i)); } while (arc !== last && i < 14);
  return i - 1;
}
// Dương → âm: [ngày, tháng, năm, nhuận?]
export function solar2lunar(dd, mm, yy) {
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = INT((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = newMoonDay(k + 1);
  if (monthStart > dayNumber) monthStart = newMoonDay(k);
  let a11 = lunarMonth11(yy); let b11 = a11; let lunarYear;
  if (a11 >= monthStart) { lunarYear = yy; a11 = lunarMonth11(yy - 1); } else { lunarYear = yy + 1; b11 = lunarMonth11(yy + 1); }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = INT((monthStart - a11) / 29);
  let leap = false; let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapDiff = leapMonthOffset(a11);
    if (diff >= leapDiff) { lunarMonth = diff + 10; if (diff === leapDiff) leap = true; }
  }
  if (lunarMonth > 12) lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
  return [lunarDay, lunarMonth, lunarYear, leap];
}
// Âm → dương: [ngày, tháng, năm] hoặc null nếu tháng nhuận không tồn tại.
export function lunar2solar(ld, lm, ly, leap = false) {
  let a11; let b11;
  if (lm < 11) { a11 = lunarMonth11(ly - 1); b11 = lunarMonth11(ly); } else { a11 = lunarMonth11(ly); b11 = lunarMonth11(ly + 1); }
  const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  let off = lm - 11; if (off < 0) off += 12;
  if (b11 - a11 > 365) {
    const leapOff = leapMonthOffset(a11);
    let leapMonth = leapOff - 2; if (leapMonth < 0) leapMonth += 12;
    if (leap && lm !== leapMonth) return null;
    if (leap || off >= leapOff) off += 1;
  } else if (leap) return null;
  return jdToDate(newMoonDay(k + off) + ld - 1);
}

export const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
export const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tị', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
export const CON_GIAP = ['Chuột', 'Trâu', 'Hổ', 'Mèo', 'Rồng', 'Rắn', 'Ngựa', 'Dê', 'Khỉ', 'Gà', 'Chó', 'Lợn'];
export const HANH = ['Kim', 'Thủy', 'Mộc', 'Hỏa', 'Thổ'];
export const CAN_HANH = ['Mộc', 'Mộc', 'Hỏa', 'Hỏa', 'Thổ', 'Thổ', 'Kim', 'Kim', 'Thủy', 'Thủy'];
export const CHI_HANH = ['Thủy', 'Thổ', 'Mộc', 'Mộc', 'Thổ', 'Hỏa', 'Hỏa', 'Thổ', 'Kim', 'Kim', 'Thổ', 'Thủy'];
export const GIO = ['Tý (23h–1h)', 'Sửu (1h–3h)', 'Dần (3h–5h)', 'Mão (5h–7h)', 'Thìn (7h–9h)', 'Tị (9h–11h)', 'Ngọ (11h–13h)', 'Mùi (13h–15h)', 'Thân (15h–17h)', 'Dậu (17h–19h)', 'Tuất (19h–21h)', 'Hợi (21h–23h)'];
export const canChi = (c, k) => `${CAN[c]} ${CHI[k]}`;
export const yearCan = (y) => (y + 6) % 10;
export const yearChi = (y) => (y + 8) % 12;
// số thứ tự trong vòng 60 Giáp Tý
export const sexa = (c, k) => { for (let n = 0; n < 60; n += 1) if (n % 10 === c && n % 12 === k) return n; return 0; };

const NAP_AM = ['Hải Trung Kim', 'Lư Trung Hỏa', 'Đại Lâm Mộc', 'Lộ Bàng Thổ', 'Kiếm Phong Kim', 'Sơn Đầu Hỏa', 'Giản Hạ Thủy', 'Thành Đầu Thổ', 'Bạch Lạp Kim', 'Dương Liễu Mộc',
  'Tuyền Trung Thủy', 'Ốc Thượng Thổ', 'Tích Lịch Hỏa', 'Tùng Bách Mộc', 'Trường Lưu Thủy', 'Sa Trung Kim', 'Sơn Hạ Hỏa', 'Bình Địa Mộc', 'Bích Thượng Thổ', 'Kim Bạch Kim',
  'Phú Đăng Hỏa', 'Thiên Hà Thủy', 'Đại Trạch Thổ', 'Thoa Xuyến Kim', 'Tang Đố Mộc', 'Đại Khê Thủy', 'Sa Trung Thổ', 'Thiên Thượng Hỏa', 'Thạch Lựu Mộc', 'Đại Hải Thủy'];
export const NAP_AM_NGHIA = {
  'Hải Trung Kim': 'vàng trong biển', 'Lư Trung Hỏa': 'lửa trong lò', 'Đại Lâm Mộc': 'cây rừng lớn', 'Lộ Bàng Thổ': 'đất ven đường', 'Kiếm Phong Kim': 'vàng mũi kiếm',
  'Sơn Đầu Hỏa': 'lửa trên núi', 'Giản Hạ Thủy': 'nước khe suối', 'Thành Đầu Thổ': 'đất trên thành', 'Bạch Lạp Kim': 'vàng chân đèn', 'Dương Liễu Mộc': 'cây dương liễu',
  'Tuyền Trung Thủy': 'nước giữa dòng suối', 'Ốc Thượng Thổ': 'đất mái nhà', 'Tích Lịch Hỏa': 'lửa sấm sét', 'Tùng Bách Mộc': 'cây tùng bách', 'Trường Lưu Thủy': 'dòng nước lớn',
  'Sa Trung Kim': 'vàng trong cát', 'Sơn Hạ Hỏa': 'lửa dưới núi', 'Bình Địa Mộc': 'cây đồng bằng', 'Bích Thượng Thổ': 'đất tò vò', 'Kim Bạch Kim': 'vàng pha bạc',
  'Phú Đăng Hỏa': 'lửa ngọn đèn', 'Thiên Hà Thủy': 'nước trên trời', 'Đại Trạch Thổ': 'đất nền nhà lớn', 'Thoa Xuyến Kim': 'vàng trang sức', 'Tang Đố Mộc': 'gỗ cây dâu',
  'Đại Khê Thủy': 'nước khe lớn', 'Sa Trung Thổ': 'đất pha cát', 'Thiên Thượng Hỏa': 'lửa trên trời', 'Thạch Lựu Mộc': 'cây thạch lựu', 'Đại Hải Thủy': 'nước biển lớn',
};
export const napAm = (c, k) => NAP_AM[Math.floor(sexa(c, k) / 2)];
export const hanhOf = (name) => name.split(' ').at(-1);

// Bát tự (tứ trụ) — tháng & năm tính theo tiết khí (năm đổi ở Lập Xuân).
export function fourPillars(dd, mm, yy, hour) {
  let d = dd; let m = mm; let y = yy;
  if (hour != null && hour >= 23) [d, m, y] = jdToDate(jdFromDate(dd, mm, yy) + 1); // giờ Tý muộn tính sang ngày sau
  const jd = jdFromDate(d, m, y);
  const lon = sunLongitudeDeg(jdFromDate(dd, mm, yy) + ((hour ?? 12) - 12) / 24 - TZ / 24);
  const mIdx = Math.floor((((lon - 315) % 360) + 360) % 360 / 30); // 0 = tháng Dần
  let by = yy; if (mm <= 2 && mIdx >= 10) by -= 1;
  const yc = yearCan(by); const yk = yearChi(by);
  const mc = (yc * 2 + 2 + mIdx) % 10; const mk = (mIdx + 2) % 12;
  const dc = (jd + 9) % 10; const dk = (jd + 1) % 12;
  const pillars = [[yc, yk], [mc, mk], [dc, dk]];
  if (hour != null) { const hk = Math.floor((hour + 1) / 2) % 12; pillars.push([(dc * 2 + hk) % 10, hk]); }
  return pillars;
}
