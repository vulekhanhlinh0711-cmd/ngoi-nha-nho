// P55: lời kinh & các mầu nhiệm Mân Côi (theo bản kinh quen dùng trong các giáo xứ Việt Nam).
export const PRAYERS = {
  sign: { name: 'Dấu Thánh Giá', text: 'Nhân danh Cha, và Con, và Thánh Thần. Amen.' },
  creed: {
    name: 'Kinh Tin Kính',
    text: 'Tôi tin kính Đức Chúa Trời là Cha phép tắc vô cùng dựng nên trời đất. Tôi tin kính Đức Chúa Giêsu Kitô là Con Một Đức Chúa Cha cùng là Chúa chúng tôi; bởi phép Đức Chúa Thánh Thần mà Người xuống thai, sinh bởi bà Maria đồng trinh; chịu nạn đời quan Phongxiô Philatô, chịu đóng đinh trên cây Thánh Giá, chết và táng xác; xuống ngục tổ tông, ngày thứ ba bởi trong kẻ chết mà sống lại; lên trời, ngự bên hữu Đức Chúa Cha phép tắc vô cùng; ngày sau bởi trời lại xuống phán xét kẻ sống và kẻ chết. Tôi tin kính Đức Chúa Thánh Thần. Tôi tin có Hội Thánh hằng có ở khắp thế này, các Thánh thông công. Tôi tin phép tha tội. Tôi tin xác loài người ngày sau sống lại. Tôi tin hằng sống vậy. Amen.',
  },
  ourFather: {
    name: 'Kinh Lạy Cha',
    text: 'Lạy Cha chúng con ở trên trời, chúng con nguyện danh Cha cả sáng, nước Cha trị đến, ý Cha thể hiện dưới đất cũng như trên trời. Xin Cha cho chúng con hôm nay lương thực hằng ngày, và tha nợ chúng con, như chúng con cũng tha kẻ có nợ chúng con. Xin chớ để chúng con sa chước cám dỗ, nhưng cứu chúng con cho khỏi sự dữ. Amen.',
  },
  hailMary: {
    name: 'Kinh Kính Mừng',
    text: 'Kính mừng Maria đầy ơn phúc, Đức Chúa Trời ở cùng Bà, Bà có phúc lạ hơn mọi người nữ, và Giêsu con lòng Bà gồm phúc lạ.\nThánh Maria Đức Mẹ Chúa Trời, cầu cho chúng con là kẻ có tội, khi nay và trong giờ lâm tử. Amen.',
  },
  glory: { name: 'Kinh Sáng Danh', text: 'Sáng danh Đức Chúa Cha, và Đức Chúa Con, và Đức Chúa Thánh Thần.\nNhư đã có trước vô cùng, và bây giờ, và hằng có, và đời đời chẳng cùng. Amen.' },
  fatima: { name: 'Lời nguyện Fatima', text: 'Lạy Chúa Giêsu, xin tha tội chúng con, xin cứu chúng con khỏi lửa hỏa ngục, xin đem các linh hồn lên thiên đàng, nhất là những linh hồn cần đến lòng Chúa thương xót hơn.' },
  salve: {
    name: 'Kinh Lạy Nữ Vương',
    text: 'Lạy Nữ Vương, Mẹ nhân lành, làm cho chúng con được sống, được vui, được cậy, thân lạy Mẹ. Chúng con con cháu E-và ở chốn khách đày, kêu đến cùng Bà; chúng con ở nơi khóc lóc than thở kêu khẩn Bà thương. Hỡi ôi! Bà là Chúa bầu chúng con, xin ghé mặt thương xem chúng con. Đến sau khỏi đày, xin cho chúng con được thấy Đức Chúa Giêsu con lòng Bà gồm phúc lạ. Ôi khoan thay! Nhân thay! Dịu thay! Thánh Maria trọn đời đồng trinh.\n— Lạy Đức Mẹ Chúa Trời, xin cầu cho chúng con.\n— Đáng chịu lời Chúa Kitô đã hứa. Amen.',
  },
};

// Bốn bộ mầu nhiệm: ngày đọc theo thói quen chung của Hội Thánh.
export const MYSTERIES = {
  joyful: {
    name: 'Năm sự Vui', icon: '🌸', days: [1, 6], dayText: 'Thứ Hai, Thứ Bảy',
    items: [
      ['Thiên Thần truyền tin cho Đức Bà chịu thai', 'cho được ở khiêm nhường', 'Lc 1,26-38'],
      ['Đức Bà đi viếng bà thánh Isave', 'cho được lòng yêu người', 'Lc 1,39-56'],
      ['Đức Bà sinh Đức Chúa Giêsu nơi hang đá', 'cho được lòng khó khăn', 'Lc 2,1-20'],
      ['Đức Bà dâng Đức Chúa Giêsu trong đền thánh', 'cho được vâng lời chịu lụy', 'Lc 2,22-38'],
      ['Đức Bà tìm được Đức Chúa Giêsu trong đền thánh', 'cho được giữ nghĩa cùng Chúa luôn', 'Lc 2,41-52'],
    ],
  },
  luminous: {
    name: 'Năm sự Sáng', icon: '✨', days: [4], dayText: 'Thứ Năm',
    items: [
      ['Đức Chúa Giêsu chịu phép rửa tại sông Giođan', 'cho được sống xứng đáng là con cái Chúa', 'Mt 3,13-17'],
      ['Đức Chúa Giêsu dự tiệc cưới tại Cana', 'cho được vâng lời Đức Mẹ', 'Ga 2,1-11'],
      ['Đức Chúa Giêsu rao giảng Nước Trời và kêu gọi sám hối', 'cho được ơn hoán cải', 'Mc 1,14-15'],
      ['Đức Chúa Giêsu biến hình trên núi', 'cho được biến đổi nên giống Chúa', 'Lc 9,28-36'],
      ['Đức Chúa Giêsu lập Bí tích Thánh Thể', 'cho được siêng năng tôn thờ Thánh Thể', 'Lc 22,14-20'],
    ],
  },
  sorrowful: {
    name: 'Năm sự Thương', icon: '✝️', days: [2, 5], dayText: 'Thứ Ba, Thứ Sáu',
    items: [
      ['Đức Chúa Giêsu lo buồn đổ mồ hôi máu', 'cho được ăn năn tội nên', 'Lc 22,39-46'],
      ['Đức Chúa Giêsu chịu đánh đòn', 'cho được hãm mình chịu khó bằng lòng', 'Ga 19,1'],
      ['Đức Chúa Giêsu chịu đội mão gai', 'cho được chịu mọi sự sỉ nhục bằng lòng', 'Mt 27,27-31'],
      ['Đức Chúa Giêsu vác cây Thánh Giá', 'cho được vác Thánh Giá theo chân Chúa', 'Lc 23,26-32'],
      ['Đức Chúa Giêsu chịu chết trên cây Thánh Giá', 'cho được đóng đinh tính xác thịt vào Thánh Giá Chúa', 'Lc 23,33-46'],
    ],
  },
  glorious: {
    name: 'Năm sự Mừng', icon: '👑', days: [0, 3], dayText: 'Thứ Tư, Chúa Nhật',
    items: [
      ['Đức Chúa Giêsu sống lại', 'cho được sống lại thật về phần linh hồn', 'Mt 28,1-10'],
      ['Đức Chúa Giêsu lên trời', 'cho được ái mộ những sự trên trời', 'Cv 1,6-11'],
      ['Đức Chúa Thánh Thần hiện xuống', 'Đức Chúa Thánh Thần xuống đầy lòng chúng ta', 'Cv 2,1-4'],
      ['Đức Chúa Trời cho Đức Mẹ lên trời', 'ơn chết lành trong tay Đức Mẹ', ''],
      ['Đức Chúa Trời thưởng Đức Mẹ trên trời', 'Đức Mẹ phù hộ cho ta được đội mão triều thiên trên nước thiên đàng', ''],
    ],
  },
};
export const SET_ORDER = ['joyful', 'luminous', 'sorrowful', 'glorious'];
export const setForDay = (weekday) => SET_ORDER.find((k) => MYSTERIES[k].days.includes(weekday));
const ORD = ['Thứ nhất', 'Thứ hai', 'Thứ ba', 'Thứ bốn', 'Thứ năm'];
const INTENT3 = ['xin cho chúng con được lòng tin', 'xin cho chúng con được lòng cậy', 'xin cho chúng con được lòng mến'];

// Trình tự cả chuỗi: mỗi bước = một lời kinh, kèm vị trí hạt trên tràng (bead).
// bead: 'cross' | 'p0' (hạt lớn dây thòng) | 'p1'..'p3' (3 hạt nhỏ) | 'medal' | `B${d}` hạt lớn chục d | `S${d}-${i}` hạt nhỏ.
export function buildSteps(setKey) {
  const M = MYSTERIES[setKey];
  const steps = [
    { p: 'sign', bead: 'cross', label: 'Mở đầu' },
    { p: 'creed', bead: 'cross', label: 'Mở đầu' },
    { p: 'ourFather', bead: 'p0', label: 'Mở đầu' },
    ...INTENT3.map((note, i) => ({ p: 'hailMary', bead: `p${i + 1}`, label: 'Mở đầu', note: `Kính Mừng ${i + 1}/3 — ${note}` })),
    { p: 'glory', bead: 'medal', label: 'Mở đầu' },
  ];
  M.items.forEach(([title, fruit, ref], d) => {
    const lab = `${M.name} · chục ${d + 1}/5`;
    steps.push({ kind: 'mystery', bead: `B${d}`, label: lab, d, title: `${ORD[d]} thì ngắm: ${title}.`, fruit: `Ta hãy xin ${fruit}.`, ref });
    steps.push({ p: 'ourFather', bead: `B${d}`, label: lab, d });
    for (let i = 0; i < 10; i += 1) steps.push({ p: 'hailMary', bead: `S${d}-${i}`, label: lab, d, note: `Kính Mừng ${i + 1}/10` });
    steps.push({ p: 'glory', bead: `S${d}-9`, label: lab, d, after: true });
    steps.push({ p: 'fatima', bead: `S${d}-9`, label: lab, d, after: true });
  });
  steps.push({ p: 'salve', bead: 'medal', label: 'Kết thúc' });
  steps.push({ p: 'sign', bead: 'cross', label: 'Kết thúc' });
  return steps;
}
