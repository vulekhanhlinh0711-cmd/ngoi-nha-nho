// Các nhịp thở dùng cho thiền hẹn giờ (tách riêng để lời hướng dẫn dùng chung, tránh vòng import).
export const PATTERNS = {
  calm: { name: 'Thư giãn 4–6', hint: 'Hít 4 giây, thở ra 6 giây — thở ra dài giúp hạ nhịp tim.', phases: [['Hít vào', 4, 1], ['Thở ra', 6, 0]] },
  box: { name: 'Thở hộp 4–4–4–4', hint: 'Hít 4, giữ 4, thở 4, giữ 4 — giúp tập trung, bình tĩnh trước việc khó.', phases: [['Hít vào', 4, 1], ['Giữ', 4, 1], ['Thở ra', 4, 0], ['Giữ', 4, 0]] },
  478: { name: '4–7–8 (dễ ngủ)', hint: 'Hít 4, giữ 7, thở ra 8 — hợp trước khi ngủ.', phases: [['Hít vào', 4, 1], ['Giữ', 7, 1], ['Thở ra', 8, 0]] },
  free: { name: 'Thiền tự do', hint: 'Chỉ hẹn giờ & chuông. Để ý hơi thở tự nhiên; tâm đi lang thang thì nhẹ nhàng quay về.', phases: null },
};
