// P59: Lời hướng dẫn thiền tiếng Việt (viết riêng cho app). Dựa trên các kỹ thuật có nghiên cứu:
// thở ra dài & thở dài theo chu kỳ (cyclic sighing), quét cơ thể (MBSR), căng–thả cơ (PMR),
// neo giác quan 5-4-3-2-1, gọi tên cảm xúc, RAIN, tự thương mình (self-compassion), gửi thương yêu (metta).
// Không thay thế chăm sóc y tế / tâm lý chuyên môn.
import { PATTERNS } from './mind-patterns.js';

export const POSTURES = { sit: '🪑 Ngồi', lie: '🛏️ Nằm', walk: '🚶‍♀️ Đi bộ' };

const OPEN = {
  sit: [
    'Chào bạn. Mình ở đây cùng bạn.',
    'Hãy ngồi xuống ở một tư thế thoải mái. Lưng thẳng nhưng không gồng cứng. Hai vai buông lỏng, hai bàn tay đặt nhẹ trên đùi.',
    'Nếu thấy dễ chịu, bạn nhẹ nhàng nhắm mắt lại. Hoặc để ánh mắt nhìn xuống sàn, phía trước mặt.',
    ['.', 3],
  ],
  lie: [
    'Chào bạn. Mình ở đây cùng bạn.',
    'Hãy nằm ngửa, hai tay xuôi theo thân, lòng bàn tay hướng lên trên. Hai chân duỗi thẳng, để bàn chân ngả tự nhiên sang hai bên.',
    'Để cho mặt nệm nâng đỡ toàn bộ cơ thể. Bạn không cần giữ gì cả. Nhắm mắt lại nếu thấy dễ chịu.',
    ['.', 3],
  ],
  walk: [
    'Chào bạn. Hôm nay mình sẽ đi cùng bạn.',
    'Hãy chọn một đoạn đường an toàn, bằng phẳng và quen thuộc. Mắt vẫn mở, ánh nhìn nhẹ nhàng hướng về phía trước vài bước chân.',
    'Bạn có thể bỏ điện thoại vào túi. Lời hướng dẫn sẽ đi cùng bạn suốt quãng đường.',
    'Trước khi bước, hãy đứng yên một chút. Cảm nhận sức nặng cơ thể dồn xuống hai bàn chân.',
    ['.', 4],
  ],
};
const ARRIVE = [
  'Hãy để ý hơi thở của bạn lúc này. Không cần thay đổi gì. Chỉ cần biết là mình đang thở.',
  ['.', 4],
  'Hít vào thật sâu bằng mũi.',
  ['.', 3],
  'Và thở ra thật chậm bằng miệng, như một tiếng thở dài.',
  ['.', 5],
  'Thêm một lần nữa. Hít vào sâu.',
  ['.', 3],
  'Thở ra, buông hết.',
  ['.', 5],
  'Giờ để hơi thở trở về nhịp tự nhiên của nó.',
  ['.', 3],
];
const CLOSE = {
  sit: [
    'Bây giờ, mình cùng chuẩn bị kết thúc.',
    'Hít vào sâu một lần. Thở ra chậm.',
    ['.', 4],
    'Từ từ đưa sự chú ý trở lại căn phòng. Nghe những âm thanh quanh bạn. Cử động nhẹ các ngón tay, ngón chân.',
    ['.', 4],
    'Khi bạn sẵn sàng, mở mắt ra. Mang theo một chút bình yên này vào phần còn lại của ngày.',
  ],
  lie: [
    'Bây giờ, mình cùng chuẩn bị kết thúc.',
    'Hít vào sâu một lần. Thở ra chậm.',
    ['.', 4],
    'Cử động nhẹ các ngón tay, ngón chân. Nếu muốn, hãy vươn vai thật dài.',
    ['.', 4],
    'Rồi từ từ nghiêng người sang một bên, nằm thêm một lát. Khi sẵn sàng, chống tay ngồi dậy thật chậm.',
  ],
  walk: [
    'Bây giờ, hãy chậm dần, rồi dừng lại.',
    'Đứng yên. Cảm nhận hai bàn chân trên mặt đất, cảm nhận cả cơ thể đang đứng đây.',
    ['.', 4],
    'Hít vào sâu một lần. Thở ra chậm.',
    ['.', 4],
    'Cảm ơn đôi chân, cảm ơn cơ thể đã đưa bạn đi. Mang sự tỉnh táo nhẹ nhàng này theo bạn nhé.',
  ],
};
const WALK_REMIND = [
  'Cảm nhận bàn chân chạm xuống mặt đất.',
  'Nhấc chân lên. Đưa chân tới. Đặt chân xuống.',
  'Nếu tâm trí đang nghĩ chuyện khác, không sao. Đưa sự chú ý trở về bàn chân.',
  'Để ý làn gió, ánh nắng, hay không khí chạm vào da.',
  'Không cần đi đến đâu cả. Mỗi bước chân là đã đến.',
];
export const BODY_REMIND = [
  'Nếu tâm trí đã trôi đi, nhẹ nhàng đưa sự chú ý trở về với cơ thể.',
  'Không cần cảm thấy gì đặc biệt. Chỉ cần để ý những gì đang có.',
  'Thở vào vùng đang chú ý. Thở ra, thả lỏng vùng ấy.',
];
const pick = (p, m) => m[p] ?? m.sit;
const open = (p) => [['bell'], ...pick(p, OPEN), ...(p === 'walk' ? [] : ARRIVE)];
const close = (p) => pick(p, CLOSE);
const eyes = (p, a = 'nhắm mắt', b = 'nhìn nhẹ về phía trước') => (p === 'walk' ? b : a);

// Quét cơ thể dùng chung.
const SCAN = [
  'Đưa sự chú ý xuống hai bàn chân. Các ngón chân, lòng bàn chân, gót chân. Ấm hay lạnh, tê hay nhẹ, cứ để ý thôi.', ['~', 12],
  'Thở ra, để hai bàn chân thả lỏng.', ['~', 6],
  'Đi lên cổ chân, bắp chân, đầu gối. Cảm nhận chúng nặng dần, mềm dần.', ['~', 12],
  'Hai đùi, hông, và vùng mông nơi tiếp xúc với mặt ghế hoặc mặt nệm. Để chúng được nâng đỡ.', ['~', 12],
  'Bây giờ là vùng bụng. Cảm nhận bụng phồng lên khi hít vào, xẹp xuống khi thở ra.', ['~', 12],
  'Lưng dưới, lưng giữa, rồi lưng trên. Ở đâu đang căng, hãy thở vào chỗ đó, và thở ra để nó mềm đi một chút.', ['~', 14],
  'Lồng ngực. Cảm nhận nhịp tim, và hơi thở nâng lên hạ xuống.', ['~', 12],
  'Hai vai. Vai thường mang nhiều gánh nặng nhất. Hãy để chúng hạ xuống, xa khỏi đôi tai.', ['~', 12],
  'Cánh tay, khuỷu tay, cổ tay, rồi hai bàn tay, đến từng đầu ngón tay.', ['~', 12],
  'Cổ và gáy. Thả lỏng.', ['~', 8],
  'Khuôn mặt. Thả lỏng quai hàm, để răng hơi tách ra. Thả lỏng lưỡi, đôi má, vùng quanh mắt, và vầng trán.', ['~', 14],
  'Cuối cùng, cảm nhận toàn bộ cơ thể như một khối thống nhất, đang thở, đang sống, ngay lúc này.', ['~', 18],
];

const S = (id, icon, title, desc, postures, min, body, extra = {}) => ({ id, icon, title, desc, postures, min, body, ...extra });

// ================= Thực hành chánh niệm (bài lẻ) =================
export const PRACTICES = [
  S('breath', '🌬️', 'Thở thư giãn', 'Thở ra dài hơn hít vào để hạ nhịp tim, bớt căng thẳng.', ['sit', 'lie'], 5, (p) => [
    ...open(p),
    'Bài tập hôm nay rất đơn giản: hít vào đếm bốn, thở ra đếm sáu. Hơi thở ra dài sẽ báo cho cơ thể biết là bạn đang an toàn.',
    'Mình sẽ đọc nhịp cùng bạn vài vòng đầu. Sau đó, bạn chỉ cần theo âm thanh: tiếng ngân đi lên là hít vào, tiếng ngân đi xuống là thở ra.',
    ['br', 6, 4, 0, 6, 0, 3],
    'Rất tốt. Tiếp tục theo nhịp nhé.',
    ['br', 10, 4, 0, 6, 0, 0],
    'Bây giờ buông nhịp đếm. Để hơi thở tự nhiên, và chỉ ngồi yên cùng cảm giác dễ chịu này.', ['~', 40],
    ...close(p),
  ], { lengths: [5, 10, 15] }),
  S('sigh', '😮‍💨', 'Thở dài giải tỏa', 'Hai lần hít vào, một lần thở ra thật dài. Cách hạ căng thẳng nhanh nhất theo nghiên cứu.', ['sit', 'lie', 'walk'], 4, (p) => [
    ['bell'], ...pick(p, OPEN),
    'Đây là cách thở dài có chủ đích. Hít vào bằng mũi, rồi hít thêm một hơi ngắn nữa cho đầy phổi. Sau đó thở ra thật chậm, thật dài bằng miệng.',
    'Thử cùng mình nhé. Hít vào.', ['.', 2], 'Hít thêm một chút nữa.', ['.', 1.5], 'Và thở ra thật dài.', ['.', 6],
    'Rất tốt. Giờ mình sẽ chỉ nhắc ngắn thôi.',
    ...[1, 2, 3, 4, 5, 6].flatMap(() => ['Hít vào.', ['.', 1.6], 'Thêm chút nữa.', ['.', 0.8], 'Thở ra dài.', ['.', 6]]),
    'Giờ thở tự nhiên. Để ý xem cơ thể đã nhẹ đi phần nào chưa.', ['~', 20],
    ...close(p),
  ], { lengths: [4, 6] }),
  S('stop', '⏸️', 'Dừng lại (STOP)', 'Một phút "phanh lại" giữa ngày bận rộn, khi đang cuống hoặc sắp phản ứng.', ['sit', 'walk'], 2, (p) => [
    ['bell'],
    'Dừng lại. Dừng việc đang làm, dù chỉ một phút.', ['.', 3],
    'Hít một hơi thật sâu.', ['.', 3], 'Thở ra thật chậm.', ['.', 5],
    'Bây giờ, quan sát. Cơ thể bạn đang thế nào? Vai có đang nhô lên không? Quai hàm có đang nghiến chặt không?', ['~', 10],
    'Trong lòng đang có cảm xúc gì? Bực bội, lo lắng, mệt, hay vội vàng? Chỉ cần gọi tên nó, không cần sửa.', ['~', 10],
    'Trong đầu đang chạy những ý nghĩ gì? Nhìn chúng như nhìn mây trôi qua.', ['~', 10],
    'Hít vào thêm một lần. Thở ra.', ['.', 5],
    'Giờ hãy tự hỏi: việc tiếp theo nên làm, nhẹ nhàng và tỉnh táo nhất, là gì?', ['~', 8],
    'Tiếp tục ngày của bạn nhé, chậm hơn một chút, tỉnh hơn một chút.',
  ], { lengths: [2, 3] }),
  S('54321', '🖐️', 'Neo giác quan 5-4-3-2-1', 'Kéo mình về hiện tại khi lo âu, hoảng, suy nghĩ chạy vòng vòng.', ['sit', 'walk'], 4, (p) => [
    ['bell'],
    'Khi lo âu dâng lên, tâm trí thường chạy về tương lai. Bài này giúp bạn quay về đây, ngay lúc này, qua các giác quan.',
    'Bài này cần mở mắt. Hít vào chậm. Thở ra chậm.', ['.', 5],
    'Nhìn quanh bạn. Tìm năm thứ bạn đang thấy. Gọi tên từng thứ, thầm trong đầu cũng được.', ['~', 18],
    'Bây giờ, bốn thứ bạn đang chạm được. Vải áo trên da, mặt bàn dưới tay, bàn chân trong giày, hay làn gió.', ['~', 16],
    'Ba âm thanh bạn đang nghe. Có âm thanh gần, có âm thanh xa. Cả tiếng thở của chính bạn.', ['~', 16],
    'Hai mùi hương bạn ngửi được. Nếu không có, hãy nhớ lại một mùi bạn yêu thích.', ['~', 12],
    'Và một vị bạn đang nếm được trong miệng. Hoặc uống một ngụm nước, thật chậm.', ['~', 10],
    'Hít vào sâu ba lần cùng mình. Một.', ['.', 5], 'Hai.', ['.', 5], 'Ba.', ['.', 5],
    'Bạn đang ở đây. Bạn an toàn. Cảm giác vừa rồi rồi sẽ qua, như mọi cơn sóng đều qua.',
  ], { lengths: [4, 6] }),
  S('body', '🫧', 'Quét cơ thể', 'Đi chậm từ chân lên đầu, thả lỏng từng vùng. Rất tốt khi mệt hoặc trước khi ngủ.', ['lie', 'sit'], 10, (p) => [
    ...open(p),
    'Trong vài phút tới, mình sẽ đưa sự chú ý đi chậm khắp cơ thể. Không cần thả lỏng cho thật giỏi. Chỉ cần để ý.',
    ...SCAN,
    ...close(p),
  ], { lengths: [7, 10, 15, 20], remind: BODY_REMIND }),
  S('eat', '🍵', 'Ăn / uống chánh niệm', 'Một ngụm trà, một miếng ăn, trọn vẹn. Cầm sẵn đồ ăn/uống trước khi bắt đầu.', ['sit'], 4, () => [
    ['bell'],
    'Hãy cầm tách trà, ly nước, hay một miếng ăn nhỏ trong tay. Đặt điện thoại xuống bên cạnh.',
    'Nhìn nó thật kỹ, như thể lần đầu bạn thấy. Màu sắc, hình dáng, hơi nóng bốc lên.', ['~', 12],
    'Đưa lại gần mũi. Hít nhẹ mùi hương. Để ý xem miệng mình có tiết nước bọt không, bụng có cồn cào không.', ['~', 12],
    'Bây giờ nếm một ngụm nhỏ, hoặc cắn một miếng nhỏ. Đừng nuốt vội. Để nó nằm trên lưỡi một chút.', ['~', 10],
    'Nhai thật chậm. Vị thay đổi thế nào? Ngọt, đắng, mặn, chua?', ['~', 14],
    'Khi nuốt, cảm nhận nó đi xuống. Rồi đặt đồ ăn xuống, thở một hơi.', ['~', 8],
    'Tiếp tục thêm vài miếng theo cách này, mình sẽ ngồi cùng bạn.', ['~', 40],
    'Trước khi kết thúc, thầm cảm ơn những người đã trồng, đã nấu, đã mang bữa ăn này đến với bạn.', ['.', 6],
  ], { lengths: [4, 7] }),
  S('walk', '🚶‍♀️', 'Đi bộ chánh niệm', 'Bước chậm, hơi thở và bàn chân đi cùng nhau. Bỏ điện thoại vào túi và nghe.', ['walk'], 10, () => [
    ...open('walk'),
    'Bây giờ bắt đầu bước, chậm hơn bình thường. Để ý ba nhịp của mỗi bước: nhấc lên, đưa tới, đặt xuống.', ['~', 20],
    'Nhấc lên.', ['.', 2], 'Đưa tới.', ['.', 2], 'Đặt xuống.', ['.', 3],
    'Tiếp tục như vậy. Cảm nhận gót chân chạm đất trước, rồi lòng bàn chân, rồi các ngón chân.', ['~', 40],
    'Bây giờ kết hợp với hơi thở. Hít vào trong hai bước. Thở ra trong ba bước. Không cần chính xác, cứ để nhịp tự tìm đến.', ['~', 50],
    'Mở rộng sự chú ý ra xung quanh. Âm thanh, màu sắc, mùi của không khí. Bạn đang đi giữa cuộc sống.', ['~', 50],
    'Nếu suy nghĩ kéo bạn đi, hãy thầm nói: "Về". Và quay lại bàn chân.', ['~', 50],
    ...close('walk'),
  ], { lengths: [5, 10, 15, 20], remind: WALK_REMIND }),
  S('kind', '💗', 'Gửi thương yêu', 'Gửi lời chúc bình an đến mình, người thân, cả người khó chịu với mình.', ['sit', 'lie'], 8, (p) => [
    ...open(p),
    'Hãy đặt một tay lên ngực, nơi trái tim. Cảm nhận hơi ấm của bàn tay.', ['~', 8],
    'Thầm nói cùng mình, với chính bạn: Mong mình được bình an.', ['.', 4], 'Mong mình được khỏe mạnh.', ['.', 4], 'Mong mình được hạnh phúc.', ['.', 4], 'Mong mình biết thương mình, như thương người mình yêu.', ['~', 14],
    'Bây giờ nghĩ tới một người bạn thương. Hình dung gương mặt họ, nụ cười của họ.', ['~', 8],
    'Mong bạn được bình an. Mong bạn được khỏe mạnh. Mong bạn được hạnh phúc.', ['~', 16],
    'Tiếp theo, một người bạn gặp hằng ngày nhưng không thân lắm. Một đồng nghiệp, một bác bảo vệ, một cô bán hàng.', ['~', 6],
    'Họ cũng mong được hạnh phúc, như bạn. Mong bạn được bình an, khỏe mạnh, hạnh phúc.', ['~', 14],
    'Nếu bạn thấy đủ sức, hãy nghĩ tới một người đang làm bạn khó chịu. Không cần nghĩ tới người khó nhất. Nếu chưa sẵn sàng, cứ quay lại gửi thương cho chính mình.', ['~', 6],
    'Người ấy cũng có nỗi khổ riêng. Mong bạn bớt khổ. Mong bạn được bình an.', ['~', 16],
    'Cuối cùng, mở rộng ra tất cả mọi người, mọi loài. Mong tất cả đều được bình an.', ['~', 16],
    ...close(p),
  ], { lengths: [5, 8, 12] }),
  S('sleep', '🌙', 'Thả lỏng để ngủ', 'Nằm trên giường, tắt đèn. Giọng nói nhỏ dần, không có chuông cuối để bạn ngủ luôn.', ['lie'], 15, () => [
    'Chào bạn. Một ngày đã qua. Bây giờ là lúc nghỉ ngơi.',
    'Nằm ở tư thế bạn thấy dễ ngủ nhất. Kéo chăn lên. Nhắm mắt lại.',
    'Hít vào bằng mũi đếm bốn, giữ đếm bảy, thở ra bằng miệng đếm tám. Nhịp này giúp cơ thể chuyển sang trạng thái nghỉ.',
    ['br', 4, 4, 7, 8, 0, 2],
    'Giờ thở tự nhiên. Mỗi lần thở ra, cơ thể lún sâu thêm một chút vào nệm.', ['~', 15],
    ...SCAN,
    'Nếu có suy nghĩ về ngày mai, về công việc, hãy nói với nó: để mai tính. Đêm nay chỉ việc nghỉ.', ['~', 20],
    'Hình dung bạn đang nằm trên một bãi cỏ mềm, dưới bầu trời đầy sao. Gió mát. Mọi thứ đều yên.', ['~', 40],
    'Không cần làm gì nữa cả. Cứ để giấc ngủ tự đến.', ['~', 60],
  ], { lengths: [10, 15, 20, 30], remind: ['Thả lỏng. Nặng dần. Ấm dần.', 'Không cần làm gì cả.', 'Cứ để giấc ngủ tự đến.'], bellEnd: false }),
];

// ================= Chuỗi thiền =================
const day = (id, title, desc, postures, min, body, extra) => S(id, '', title, desc, postures, min, body, extra);
export const SERIES = [
  {
    id: 'focus7', icon: '🎯', title: '7 ngày rèn sự tập trung', desc: 'Mỗi ngày một "điểm neo" khác nhau. Tâm lang thang là bình thường. Mỗi lần kéo về là một lần tập luyện.',
    days: [
      day('f1', 'Đếm hơi thở', 'Đếm từ 1 đến 10, lạc thì đếm lại từ đầu.', ['sit', 'lie'], 8, (p) => [
        ...open(p),
        'Chào mừng bạn đến với ngày đầu tiên. Sự tập trung giống như một cơ bắp. Hôm nay mình bắt đầu tập nó bằng cách đơn giản nhất: đếm hơi thở.',
        'Mỗi lần thở ra, đếm một số. Thở ra, một. Thở ra, hai. Đến mười thì quay lại một.',
        'Nếu bạn lạc mất số, hoặc lỡ đếm quá mười, không sao cả. Mỉm cười và bắt đầu lại từ một. Đó chính là bài tập.',
        'Mình đếm cùng bạn vài số đầu nhé.', ['.', 3], 'Một.', ['.', 5], 'Hai.', ['.', 5], 'Ba.', ['.', 5],
        'Giờ bạn tự đếm tiếp.', ['~', 60],
        'Bạn đã lạc mấy lần rồi? Không quan trọng. Cứ quay lại một.', ['~', 60],
        'Tiếp tục đếm, nhẹ nhàng thôi, không cần cố.', ['~', 60],
        ...close(p),
        'Ngày mai mình sẽ thử một điểm neo khác. Hẹn gặp lại bạn.',
      ], { lengths: [5, 8, 12] }),
      day('f2', 'Bụng phồng, bụng xẹp', 'Neo sự chú ý ở chuyển động của bụng.', ['sit', 'lie'], 8, (p) => [
        ...open(p),
        'Ngày thứ hai. Hôm nay điểm neo là vùng bụng.',
        'Nếu muốn, hãy đặt một bàn tay lên bụng, ngay dưới rốn.', ['.', 4],
        'Khi hít vào, bụng phồng lên. Khi thở ra, bụng xẹp xuống. Bạn có thể thầm ghi nhận: phồng, xẹp.', ['~', 20],
        'Phồng.', ['.', 4], 'Xẹp.', ['.', 5], 'Phồng.', ['.', 4], 'Xẹp.', ['.', 5],
        'Để ý cả những khoảng nghỉ rất nhỏ giữa hai hơi thở.', ['~', 60],
        'Khi phát hiện mình đang nghĩ chuyện khác, hãy khen mình một chút, vì đã nhận ra. Rồi quay lại với bụng.', ['~', 70],
        'Phồng, xẹp. Chỉ vậy thôi.', ['~', 50],
        ...close(p),
      ], { lengths: [5, 8, 12] }),
      day('f3', 'Lắng nghe âm thanh', 'Dùng âm thanh làm điểm neo, kể cả tiếng ồn.', ['sit', 'lie', 'walk'], 8, (p) => [
        ...open(p),
        'Ngày thứ ba. Hôm nay mình không dùng hơi thở, mà dùng âm thanh làm điểm neo.',
        'Hãy để đôi tai mở rộng. Đón nhận mọi âm thanh: gần, xa, to, nhỏ. Không cần thích hay ghét chúng.', ['~', 25],
        'Thử gọi tên nhẹ nhàng: tiếng xe, tiếng quạt, tiếng người nói. Rồi buông tên gọi, chỉ nghe âm thanh thuần túy.', ['~', 40],
        'Để ý âm thanh bắt đầu, và kết thúc. Mỗi âm thanh đến rồi đi, như mọi thứ khác.', ['~', 50],
        'Cả những khoảng lặng giữa các âm thanh. Hãy nghe cả sự im lặng.', ['~', 50],
        'Nếu có tiếng ồn làm bạn khó chịu, hãy để ý cả cảm giác khó chịu ấy. Rồi quay lại lắng nghe.', ['~', 40],
        ...close(p),
      ], { lengths: [5, 8, 12] }),
      day('f4', 'Cảm giác đôi bàn tay', 'Điểm neo là cảm giác rất nhỏ ở hai bàn tay.', ['sit', 'lie'], 8, (p) => [
        ...open(p),
        'Ngày thứ tư. Hôm nay điểm neo là hai bàn tay. Đặt chúng yên, lòng bàn tay ngửa lên hoặc úp xuống.',
        'Đưa toàn bộ sự chú ý vào bàn tay trái. Bạn cảm thấy gì? Hơi ấm, tê tê, rần rần, hay nhịp mạch đập?', ['~', 25],
        'Giờ chuyển sang bàn tay phải.', ['~', 25],
        'Bây giờ, cảm nhận cả hai bàn tay cùng lúc.', ['~', 40],
        'Đây là bài tập tinh tế. Cảm giác có thể rất mờ nhạt. Không sao cả, càng mờ, sự chú ý của bạn càng phải mịn hơn.', ['~', 60],
        'Lạc đi thì quay về đầu ngón tay.', ['~', 50],
        ...close(p),
      ], { lengths: [5, 8, 12] }),
      day('f5', 'Gọi tên ý nghĩ', 'Nhận ra mình đang nghĩ, gọi tên nhẹ nhàng: lo lắng, kế hoạch, nhớ lại…', ['sit', 'lie', 'walk'], 10, (p) => [
        ...open(p),
        'Ngày thứ năm. Hôm nay mình làm bạn với những ý nghĩ, thay vì chống lại chúng.',
        'Neo vào hơi thở như các ngày trước. Nhưng khi nhận ra mình đang nghĩ, hãy gọi tên loại ý nghĩ đó, thật nhẹ nhàng.',
        'Ví dụ: "kế hoạch" nếu bạn đang lên lịch. "Lo lắng" nếu đang sợ chuyện gì đó. "Nhớ lại" nếu đang nghĩ về quá khứ. "Phán xét" nếu đang chê mình hay chê người.',
        'Gọi tên xong, quay về hơi thở. Không cần đuổi ý nghĩ đi.', ['~', 60],
        'Bạn có để ý loại ý nghĩ nào hay xuất hiện nhất không?', ['~', 60],
        'Ý nghĩ chỉ là ý nghĩ. Không phải là sự thật, và cũng không phải là bạn.', ['~', 70],
        'Tiếp tục: nhận ra, gọi tên, quay về.', ['~', 60],
        ...close(p),
      ], { lengths: [6, 10, 15] }),
      day('f6', 'Một ngọn nến', 'Tập trung vào một hình ảnh: ngọn nến trong tâm trí.', ['sit'], 8, (p) => [
        ...open(p),
        'Ngày thứ sáu. Hôm nay mình tập trung vào một hình ảnh.',
        'Hình dung trước mặt bạn có một ngọn nến đang cháy, trong một căn phòng không có gió. Ngọn lửa đứng yên, sáng và ấm.', ['~', 20],
        'Nhìn kỹ ngọn lửa. Phần lõi xanh ở dưới, phần vàng cam ở giữa, đầu ngọn lửa nhọn và sáng.', ['~', 30],
        'Nếu hình ảnh mờ đi, không sao. Hãy thắp lại nó trong tâm trí.', ['~', 50],
        'Mỗi hơi thở vào, ngọn lửa sáng hơn một chút. Mỗi hơi thở ra, tâm bạn tĩnh hơn một chút, như căn phòng không gió.', ['~', 60],
        'Giữ ngọn nến ấy. Một điểm duy nhất.', ['~', 50],
        'Bây giờ, để ngọn nến tan dần. Mang ánh sáng ấy vào trong lồng ngực.', ['~', 15],
        ...close(p),
      ], { lengths: [5, 8, 12] }),
      day('f7', 'Nhận biết rộng mở', 'Ngày cuối: không neo vào gì, chỉ nhận biết mọi thứ đến rồi đi.', ['sit', 'lie', 'walk'], 10, (p) => [
        ...open(p),
        'Ngày thứ bảy, ngày cuối cùng. Bạn đã tập với hơi thở, bụng, âm thanh, bàn tay, ý nghĩ, và một hình ảnh.',
        'Hôm nay, mình mở rộng tất cả. Bắt đầu với hơi thở vài nhịp.', ['~', 20],
        'Giờ để sự chú ý mở ra, như bầu trời rộng. Âm thanh, cảm giác cơ thể, ý nghĩ, cảm xúc. Tất cả đều là những đám mây trôi qua bầu trời ấy.', ['~', 60],
        'Không giữ lại gì. Không đuổi đi gì. Chỉ nhận biết: à, cái này đang có mặt.', ['~', 70],
        'Nếu thấy bị cuốn đi quá xa, hãy quay về hơi thở vài nhịp, rồi mở rộng trở lại.', ['~', 70],
        'Bạn chính là bầu trời. Không phải đám mây.', ['~', 40],
        'Bảy ngày vừa qua, bạn đã dành thời gian cho chính mình mỗi ngày. Hãy ghi nhận điều đó. Cảm ơn bạn đã kiên trì.',
        'Từ giờ, bạn có thể chọn bất kỳ điểm neo nào bạn thấy hợp nhất, và tập mỗi ngày vài phút.',
        ...close(p),
      ], { lengths: [6, 10, 15] }),
    ],
  },
  {
    id: 'morning', icon: '🌅', title: 'Chú tâm buổi sáng', desc: 'Vài phút đầu ngày để tỉnh táo, nhẹ nhàng và rõ ràng trước khi lao vào công việc.',
    days: [
      day('m1', 'Thức dậy cùng hơi thở', 'Làm ngay trên giường, trước khi cầm điện thoại.', ['lie', 'sit'], 5, (p) => [
        ['bell'],
        'Chào buổi sáng. Trước khi cầm điện thoại, trước khi nghĩ tới việc phải làm, hãy dành vài phút này cho chính bạn.',
        p === 'lie' ? 'Cứ nằm yên trên giường. Mắt có thể vẫn nhắm.' : 'Ngồi dậy, tựa lưng vào đầu giường, hai chân chạm sàn nếu được.',
        'Hít vào thật sâu. Cảm nhận không khí buổi sáng mát lạnh đi vào.', ['.', 4], 'Thở ra chậm.', ['.', 5],
        'Để ý cơ thể vừa thức dậy. Nặng hay nhẹ, mỏi hay khỏe. Chỉ cần biết thôi.', ['~', 20],
        'Mỗi hơi thở vào, như đang bật đèn từng căn phòng trong ngôi nhà cơ thể. Mỗi hơi thở ra, cửa sổ mở ra đón nắng.', ['~', 30],
        'Thầm nói: Một ngày mới. Mình còn sống, còn thở. Đó đã là một món quà.', ['~', 20],
        'Duỗi người thật dài. Vươn hai tay qua đầu, duỗi mũi chân.', ['.', 6],
        'Khi sẵn sàng, mở mắt ra, và mỉm cười với ngày mới.',
      ], { lengths: [3, 5, 8] }),
      day('m2', 'Đặt ý định cho ngày', 'Chọn một phẩm chất bạn muốn mang theo hôm nay.', ['sit', 'lie'], 6, (p) => [
        ...open(p),
        'Ý định khác với mục tiêu. Mục tiêu là việc phải xong. Ý định là cách bạn muốn sống trong ngày.',
        'Hãy tự hỏi: hôm nay, mình muốn là người như thế nào? Kiên nhẫn? Bình tĩnh? Dịu dàng với bản thân? Rõ ràng, dứt khoát?', ['~', 25],
        'Chọn một từ thôi. Một từ đơn giản.', ['~', 15],
        'Bây giờ hình dung bạn mang từ ấy vào ngày hôm nay. Lúc họp. Lúc nhắn tin nhắc việc. Lúc có ai đó làm bạn bực.', ['~', 40],
        'Mỗi khi hơi thở vào, thầm nói từ ấy. Mỗi hơi thở ra, để nó thấm vào cơ thể.', ['~', 40],
        'Trong ngày, mỗi khi nhớ lại từ này, hãy hít một hơi thật sâu. Đó là cách bạn quay về.',
        ...close(p),
      ], { lengths: [4, 6, 10] }),
      day('m3', 'Biết ơn buổi sáng', 'Ba điều nhỏ để biết ơn, cảm nhận trong cơ thể.', ['sit', 'lie', 'walk'], 6, (p) => [
        ...open(p),
        'Sáng nay, mình cùng tập biết ơn. Không phải bằng suy nghĩ, mà bằng cảm nhận.',
        'Nghĩ tới một điều nhỏ bạn biết ơn. Một chiếc giường ấm. Một ly cà phê. Một người đang ở cạnh bạn.', ['~', 20],
        'Để ý xem khi nghĩ tới nó, lồng ngực có ấm lên chút nào không. Ở lại với cảm giác ấy.', ['~', 25],
        'Điều thứ hai. Có thể là một người đã giúp bạn, dù rất nhỏ.', ['~', 25],
        'Điều thứ ba. Có thể là chính cơ thể bạn. Đôi mắt nhìn thấy, đôi chân bước đi, trái tim vẫn đập đều.', ['~', 25],
        'Mang ba điều này theo bạn. Lát nữa, bạn có thể ghi chúng vào mục Biết ơn hôm nay.',
        ...close(p),
      ], { lengths: [4, 6, 10] }),
      day('m4', 'Đánh thức cơ thể', 'Vận động chậm, nhẹ, theo hơi thở. Đứng hoặc ngồi.', ['sit'], 6, () => [
        ['bell'],
        'Sáng nay mình đánh thức cơ thể bằng vài động tác thật chậm. Đứng hoặc ngồi đều được. Nghe theo cơ thể, đừng ép.',
        'Hít vào, đưa hai tay lên cao qua đầu.', ['.', 4], 'Thở ra, hạ tay xuống thật chậm.', ['.', 5],
        'Lần nữa. Hít vào, tay lên.', ['.', 4], 'Thở ra, tay xuống.', ['.', 5],
        'Bây giờ xoay vai. Nâng vai lên sát tai, kéo ra sau, và thả xuống. Làm chậm năm lần.', ['~', 20],
        'Nghiêng đầu sang phải, để tai gần vai. Thở ba hơi.', ['.', 12], 'Sang trái. Thở ba hơi.', ['.', 12],
        'Đan hai tay, vươn ra phía trước, cong lưng như con mèo. Thở.', ['.', 10],
        'Xoay nhẹ cổ tay, cổ chân.', ['~', 12],
        'Đứng yên hoặc ngồi yên. Cảm nhận máu đang chảy, cơ thể đang ấm lên, tỉnh táo.', ['~', 20],
        'Cơ thể bạn đã sẵn sàng. Chúc bạn một ngày nhẹ nhàng.',
      ], { lengths: [4, 6] }),
      day('m5', 'Một việc quan trọng nhất', 'Gạn lọc giữa trăm việc, tìm một việc cần ưu tiên. Rất hợp ngày nhiều việc.', ['sit', 'walk'], 6, (p) => [
        ...open(p),
        'Hôm nay có lẽ bạn có rất nhiều việc. Những việc phải làm, phải nhắc, phải chờ người khác. Trước khi lao vào, hãy cùng mình lắng lại.',
        'Hình dung tất cả các việc như những chiếc lá trôi trên mặt suối. Bạn ngồi trên bờ, nhìn chúng trôi qua. Không cần vớt chiếc nào lên vội.', ['~', 30],
        'Bây giờ hỏi lòng mình: nếu hôm nay chỉ làm xong một việc thôi, việc nào sẽ khiến mình nhẹ nhõm nhất?', ['~', 25],
        'Đừng nghĩ quá nhiều. Việc đầu tiên hiện lên thường là câu trả lời.', ['~', 15],
        'Hình dung bạn đang làm việc ấy, bình tĩnh, từng bước. Và hình dung lúc nó xong, cảm giác nhẹ nhõm ra sao.', ['~', 30],
        'Những việc còn lại vẫn ở đó. Chúng sẽ được làm, từng việc một. Bạn không cần ôm hết cùng lúc.',
        'Hít vào, mình rõ ràng. Thở ra, mình bình tĩnh.', ['~', 15],
        'Lát nữa, hãy đánh dấu việc ấy là ưu tiên trong mục Công việc nhé.',
        ...close(p),
      ], { lengths: [4, 6, 10] }),
    ],
  },
  {
    id: 'bodyobs', icon: '🫧', title: 'Quan sát cơ thể', desc: 'Lắng nghe cơ thể, nơi giữ căng thẳng mà ta hay bỏ quên khi bận rộn.',
    days: [
      day('b1', 'Quét toàn thân', 'Đi từ chân lên đầu, ghi nhận không phán xét.', ['lie', 'sit'], 10, (p) => [
        ...open(p),
        'Cơ thể luôn ở hiện tại, chỉ có tâm trí là đi đâu đó. Quan sát cơ thể là cách nhanh nhất để quay về.',
        ...SCAN, ...close(p),
      ], { lengths: [7, 10, 15, 20], remind: BODY_REMIND }),
      day('b2', 'Căng rồi thả', 'Gồng từng nhóm cơ 5 giây rồi buông, cảm nhận sự khác biệt.', ['lie', 'sit'], 10, (p) => [
        ...open(p),
        'Hôm nay mình tập "căng rồi thả". Khi bạn gồng một nhóm cơ rồi buông ra, cơ thể sẽ học được cảm giác thả lỏng thật sự là thế nào.',
        'Đừng gồng tới mức đau. Nếu vùng nào đang đau hay bị thương, bỏ qua vùng đó.',
        ...[
          ['Hai bàn chân: quặp các ngón chân lại', 'Thả ra'],
          ['Bắp chân và đùi: duỗi thẳng chân, gồng chặt', 'Buông'],
          ['Mông và bụng: siết lại', 'Thả lỏng'],
          ['Hai bàn tay: nắm chặt thành nắm đấm', 'Mở tay ra'],
          ['Cánh tay: gập khuỷu, gồng bắp tay', 'Buông xuống'],
          ['Hai vai: nhún lên sát tai', 'Thả rơi xuống'],
          ['Khuôn mặt: nhăn hết lại, nhắm chặt mắt, mím môi', 'Thả lỏng toàn bộ khuôn mặt'],
        ].flatMap(([a, b]) => [`${a}. Gồng lại, giữ.`, ['.', 5], `${b}.`, ['~', 12], 'Cảm nhận sự khác biệt giữa lúc căng và lúc thả.', ['.', 4]]),
        'Bây giờ cảm nhận toàn bộ cơ thể, nặng và mềm.', ['~', 30],
        ...close(p),
      ], { lengths: [8, 10, 15] }),
      day('b3', 'Nơi giữ căng thẳng', 'Vai, quai hàm, trán, bụng: những nơi stress hay trú ngụ.', ['sit', 'lie'], 8, (p) => [
        ...open(p),
        'Mỗi người có những nơi riêng cất giữ căng thẳng. Hôm nay mình đi tìm chúng.',
        'Quai hàm. Bạn có đang nghiến răng không? Hãy để răng tách nhau ra một chút, lưỡi nằm mềm trong miệng.', ['~', 25],
        'Vầng trán và giữa hai lông mày. Nếu đang nhíu, hãy để nó giãn ra, như mặt hồ phẳng lặng.', ['~', 25],
        'Hai vai và gáy. Đây là nơi chúng ta gánh trách nhiệm. Thở vào đó. Thở ra, để vai hạ xuống.', ['~', 30],
        'Vùng bụng và dạ dày. Lo lắng hay thắt lại ở đây. Để bụng mềm ra, phồng tự do khi thở.', ['~', 30],
        'Còn nơi nào khác đang lên tiếng không? Ghé thăm nó, như ghé thăm một người bạn đang mệt.', ['~', 30],
        'Ghi nhớ những nơi này. Trong ngày, khi thấy căng, hãy kiểm tra: hàm, trán, vai, bụng.',
        ...close(p),
      ], { lengths: [5, 8, 12] }),
      day('b4', 'Ở cùng cảm giác khó chịu', 'Khi đau mỏi, thay vì chống lại, học cách ở cạnh nó.', ['sit', 'lie'], 8, (p) => [
        ...open(p),
        'Hôm nay mình tập ở cùng cảm giác khó chịu: một chỗ mỏi, chỗ đau âm ỉ, hay chỉ là sự bứt rứt.',
        'Lưu ý: nếu đang đau dữ dội, hoặc cơn đau mới và lạ, hãy đi khám. Bài này dành cho những khó chịu quen thuộc, nhẹ.',
        'Tìm một nơi trong cơ thể đang khó chịu. Đặt sự chú ý gần nó, ở rìa của nó trước.', ['~', 20],
        'Mô tả nó, như một nhà khoa học tò mò: Nó nóng hay lạnh? Nhói hay âm ỉ? Đứng yên hay thay đổi?', ['~', 30],
        'Để ý cảm giác thật, và câu chuyện mình kể thêm về nó, như "sao cứ đau mãi", "chắc bệnh rồi". Thử buông câu chuyện, chỉ giữ cảm giác.', ['~', 30],
        'Thở vào quanh vùng ấy, như ôm nó bằng hơi thở. Thở ra, để vùng xung quanh mềm đi.', ['~', 40],
        'Bạn không cần thích nó. Chỉ cần cho phép nó có mặt, một lúc thôi.', ['~', 30],
        'Giờ chuyển sự chú ý sang một vùng đang dễ chịu, như bàn tay hay bàn chân. Cơ thể không chỉ có khó chịu.', ['~', 20],
        ...close(p),
      ], { lengths: [5, 8, 12] }),
      day('b5', 'Cảm ơn cơ thể', 'Một lời cảm ơn cho cơ thể đã gánh bạn qua mọi ngày.', ['lie', 'sit'], 7, (p) => [
        ...open(p),
        'Cơ thể làm việc cho bạn mỗi giây, kể cả khi bạn quên nó. Hôm nay, mình dành thời gian cảm ơn nó.',
        'Cảm ơn đôi chân đã đưa bạn đi khắp nơi.', ['~', 14],
        'Cảm ơn đôi tay đã làm việc, đã nấu ăn, đã ôm người thương.', ['~', 14],
        'Cảm ơn cái bụng, hệ tiêu hóa, đã âm thầm nuôi bạn.', ['~', 14],
        'Cảm ơn trái tim, đập không nghỉ từ trước khi bạn chào đời.', ['~', 14],
        'Cảm ơn hai lá phổi, đang thở cho bạn, ngay lúc này.', ['~', 14],
        'Cảm ơn đôi mắt, đôi tai, và bộ não đã cố gắng rất nhiều.', ['~', 14],
        'Nếu có phần nào của cơ thể bạn hay chê, hãy nói với nó: Mình xin lỗi vì đã khắt khe. Cảm ơn bạn đã luôn ở đây.', ['~', 25],
        ...close(p),
      ], { lengths: [5, 7, 10] }),
    ],
  },
  {
    id: 'period', icon: '🌸', title: 'Cho kỳ nguyệt san', desc: 'Dịu cơn đau bụng, thả lỏng lưng hông, đón nhận cảm xúc thất thường, và cho phép mình nghỉ.',
    note: 'Thiền giúp dịu đi, không thay thuốc. Nếu đau dữ dội tới mức không làm gì được, ra máu nhiều bất thường, hay đau kèm sốt, hãy đi khám phụ khoa nhé.',
    days: [
      day('p1', 'Dịu cơn đau bụng', 'Hơi thở bụng chậm + bàn tay ấm. Có thể chườm túi ấm.', ['lie', 'sit'], 8, (p) => [
        ...open(p),
        'Những ngày này cơ thể bạn đang làm một việc rất vất vả. Mình ở đây cùng bạn.',
        'Nếu có túi chườm ấm, hãy đặt lên bụng dưới. Nếu không, xoa hai bàn tay vào nhau cho ấm, rồi đặt nhẹ lên bụng, dưới rốn.', ['~', 12],
        'Cảm nhận hơi ấm từ bàn tay thấm dần vào trong.', ['~', 12],
        'Bây giờ thở thật chậm vào bụng. Hít vào, bụng phồng nhẹ lên dưới bàn tay. Thở ra dài hơn, bụng mềm xuống.',
        ['br', 6, 4, 0, 7, 0, 3],
        'Khi cơn quặn đến, đừng gồng người lại. Hãy thở ra thật dài, như để cơn đau có chỗ đi qua.', ['~', 25],
        'Hình dung một làn ấm áp màu hồng nhạt, lan dần từ bàn tay vào tử cung, vào lưng dưới. Mỗi hơi thở ra, các thớ cơ giãn ra một chút.', ['~', 40],
        'Cơn đau đến theo từng đợt, rồi rút đi. Bạn không cần chống lại nó. Chỉ cần thở cùng nó.', ['~', 50],
        'Nói với cơ thể: Cảm ơn bạn. Mình sẽ chăm sóc bạn thật dịu dàng hôm nay.', ['~', 20],
        ...close(p),
      ], { lengths: [5, 8, 12] }),
      day('p2', 'Thả lỏng lưng dưới & hông', 'Nằm co gối, thở vào vùng lưng hông đang mỏi.', ['lie'], 8, () => [
        ['bell'],
        'Hãy nằm ngửa, co hai đầu gối lại, bàn chân đặt trên nệm. Hoặc nằm nghiêng, kẹp một chiếc gối giữa hai đầu gối. Tư thế nào dễ chịu nhất cho lưng.',
        'Nếu muốn, ôm hai đầu gối vào ngực, lắc nhẹ sang trái, sang phải, như đang tự massage lưng dưới.', ['~', 20],
        'Bây giờ thả chân về tư thế dễ chịu. Đưa sự chú ý tới vùng lưng dưới.',
        'Hít vào, tưởng tượng hơi thở đi xuống tận lưng dưới, làm nó nở ra. Thở ra, lưng mềm và lún xuống nệm.', ['~', 40],
        'Đến vùng hông và xương chậu. Vùng này đang làm việc nhiều. Thở vào đó, và thở ra để buông.', ['~', 40],
        'Thả lỏng cả đùi trong, mông, sàn chậu. Những nơi ta thường gồng mà không biết.', ['~', 40],
        'Ở yên đây. Không cần làm gì. Cơ thể bạn được phép nghỉ.', ['~', 50],
        ...close('lie'),
      ], { lengths: [5, 8, 12] }),
      day('p3', 'Cảm xúc thất thường', 'Dễ khóc, dễ cáu, nhạy cảm hơn? Không phải lỗi của bạn.', ['sit', 'lie'], 8, (p) => [
        ...open(p),
        'Trước và trong kỳ, nội tiết thay đổi khiến cảm xúc lên xuống: dễ cáu, dễ tủi thân, dễ khóc, thấy mọi thứ nặng nề hơn. Điều đó không có nghĩa là bạn yếu đuối hay khó tính.',
        'Hãy để ý lúc này trong lòng đang có gì. Gọi tên nó thật nhẹ: buồn, cáu, mệt, tủi, nhạy cảm.', ['~', 25],
        'Đặt tay lên ngực. Nói với mình: Cảm xúc này có thật. Nhưng nó đang được phóng to bởi cơ thể. Nó sẽ dịu đi trong vài ngày.', ['~', 25],
        'Nếu có chuyện gì làm bạn khó chịu hôm nay, chưa cần giải quyết. Hãy hẹn với nó: mình sẽ nhìn lại chuyện này khi đã khỏe hơn.', ['~', 30],
        'Thở vào, mình dịu dàng với mình. Thở ra, mình cho phép mình nhạy cảm.', ['~', 40],
        'Hôm nay bạn có thể nhờ người thân giúp đỡ, có thể nói không với việc chưa cần thiết, có thể nghỉ sớm hơn. Bạn xứng đáng được chăm sóc.', ['~', 20],
        ...close(p),
      ], { lengths: [5, 8, 12] }),
      day('p4', 'Nghỉ ngơi không áy náy', 'Nằm nghỉ sâu, buông cảm giác "lẽ ra phải làm thêm".', ['lie'], 12, () => [
        ['bell'],
        'Hãy nằm ở tư thế dễ chịu nhất, đắp chăn, chườm ấm nếu cần.',
        'Có thể trong đầu đang có giọng nói: lẽ ra mình phải làm thêm việc này, việc kia. Hãy cảm ơn giọng nói ấy, rồi nói: hôm nay mình chọn nghỉ ngơi.', ['~', 20],
        'Nghỉ ngơi không phải lười biếng. Nghỉ ngơi là một phần của việc chăm sóc cơ thể, như ăn và uống.', ['~', 15],
        'Thở ra dài. Cơ thể nặng dần, ấm dần.', ['br', 5, 4, 0, 7, 0, 2],
        ...SCAN,
        'Ở lại trong sự nghỉ ngơi này. Nếu buồn ngủ, cứ ngủ.', ['~', 60],
      ], { lengths: [8, 12, 20], remind: ['Thả lỏng. Nghỉ ngơi là xứng đáng.', 'Không cần làm gì cả.', 'Thở ra, nặng dần, ấm dần.'], bellEnd: false }),
    ],
  },
  {
    id: 'emotions', icon: '🤍', title: 'Ôm ấp cảm xúc trái ngược', desc: 'Khi vừa thương vừa giận, vừa mong vừa sợ: học cách để các cảm xúc cùng có mặt mà không bị cuốn đi.',
    note: 'Nếu cảm xúc quá nặng nề kéo dài nhiều tuần, mất ngủ, hay có ý nghĩ làm hại bản thân, hãy nói chuyện với người thân và tìm chuyên gia tâm lý. Bạn không phải một mình.',
    days: [
      day('e1', 'Gọi tên cảm xúc', 'Gọi đúng tên cảm xúc làm nó dịu đi.', ['sit', 'lie', 'walk'], 7, (p) => [
        ...open(p),
        'Các nhà nghiên cứu nhận thấy: chỉ cần gọi đúng tên một cảm xúc, vùng não báo động sẽ dịu đi. Hôm nay mình tập điều đó.',
        'Hãy nhớ lại một chuyện gần đây làm bạn bận lòng. Không cần chuyện nặng nhất. Một chuyện vừa vừa thôi.', ['~', 20],
        'Trong lòng bạn đang có gì? Hãy thử tìm từ chính xác. Không chỉ là "khó chịu", mà là: thất vọng? Bị coi thường? Lo lắng? Xấu hổ? Tủi thân? Ghen tị?', ['~', 30],
        'Có thể có nhiều hơn một cảm xúc. Gọi tên từng cái: à, có giận. À, cũng có buồn. À, có cả sợ nữa.', ['~', 30],
        'Thầm nói: "Mình đang cảm thấy …" và điền vào. Nói "mình đang cảm thấy giận", thay vì "mình là người nóng tính".', ['~', 30],
        'Để ý xem sau khi gọi tên, cảm xúc có thay đổi gì không. Dù chỉ một chút.', ['~', 20],
        ...close(p),
      ], { lengths: [5, 7, 10] }),
      day('e2', 'Cảm xúc nằm ở đâu', 'Tìm nơi cảm xúc hiện ra trong cơ thể và thở cùng nó.', ['sit', 'lie'], 8, (p) => [
        ...open(p),
        'Cảm xúc không chỉ ở trong đầu. Nó luôn có một chỗ trong cơ thể.',
        'Nhớ lại chuyện đang làm bạn bận lòng. Để cảm xúc ấy hiện lên một chút.', ['~', 15],
        'Bây giờ quét cơ thể. Cảm xúc ấy nằm ở đâu? Thắt ở cổ họng? Nặng ở ngực? Nóng ở mặt? Cồn cào ở bụng?', ['~', 30],
        'Khi tìm thấy, hãy đặt bàn tay lên chỗ đó, nhẹ nhàng như đặt tay lên vai một người bạn.', ['~', 15],
        'Nó to cỡ nào? Có hình dạng, màu sắc gì không? Nó có thay đổi khi bạn để ý tới không?', ['~', 30],
        'Thở vào quanh nó. Không phải để đẩy nó đi, mà để cho nó thêm chỗ. Như mở rộng căn phòng cho một vị khách.', ['~', 40],
        'Thầm nói: "Không sao. Cứ ở đây. Mình đang ở cạnh bạn."', ['~', 30],
        ...close(p),
      ], { lengths: [5, 8, 12] }),
      day('e3', 'Bốn bước RAIN', 'Nhận ra, Cho phép, Tìm hiểu, Nuôi dưỡng: khi bị một cảm xúc lớn cuốn đi.', ['sit', 'lie'], 10, (p) => [
        ...open(p),
        'Hôm nay mình đi qua bốn bước, gọi tắt là RAIN, như cơn mưa làm dịu đất khô. Nhận ra. Cho phép. Tìm hiểu. Nuôi dưỡng.',
        'Nghĩ tới một tình huống đang làm bạn khó chịu. Có thể là drama ở chỗ làm, một lời nói làm bạn tổn thương.', ['~', 15],
        'Bước một: Nhận ra. Chuyện gì đang diễn ra trong mình? Hãy gọi tên những cảm xúc và suy nghĩ đang có mặt.', ['~', 30],
        'Bước hai: Cho phép. Thầm nói "được rồi, cứ ở đây". Bạn không cần thích nó, không cần đồng ý với nó. Chỉ cần ngừng chiến đấu với nó một lát.', ['~', 35],
        'Bước ba: Tìm hiểu, với sự dịu dàng. Cảm xúc này nằm ở đâu trong cơ thể? Nó đang muốn bảo vệ điều gì cho bạn? Phần sâu nhất bên trong đang cần gì: được công nhận? được an toàn? được tôn trọng?', ['~', 45],
        'Bước bốn: Nuôi dưỡng. Đặt tay lên ngực. Hãy nói với mình điều mà một người bạn tốt nhất sẽ nói. Có thể là: "Chuyện này thật khó. Bạn đã cố gắng rồi. Mình ở đây."', ['~', 40],
        'Sau cơn mưa, hãy ở lại và để ý: bạn rộng lớn hơn cảm xúc này. Bạn là người đang chứng kiến nó.', ['~', 30],
        ...close(p),
      ], { lengths: [7, 10, 15] }),
      day('e4', 'Vừa thế này, vừa thế kia', 'Giữ hai cảm xúc trái ngược cùng lúc: thương mà giận, mong mà sợ.', ['sit', 'lie', 'walk'], 9, (p) => [
        ...open(p),
        'Có những lúc ta mang trong lòng hai cảm xúc trái ngược. Thương một người mà vẫn giận họ. Muốn thay đổi mà vẫn sợ. Biết ơn công việc mà vẫn mệt mỏi vì nó.',
        'Tâm trí thường muốn chọn một bên. Nhưng hôm nay, mình tập để cả hai cùng có mặt.',
        'Hãy nghĩ tới một tình huống mà bạn đang có hai cảm xúc như thế.', ['~', 20],
        'Hình dung bàn tay phải đang cầm cảm xúc thứ nhất. Gọi tên nó. Cảm nhận sức nặng của nó.', ['~', 25],
        'Bây giờ, bàn tay trái cầm cảm xúc thứ hai. Gọi tên nó. Nó nặng hay nhẹ hơn?', ['~', 25],
        'Thử nói thầm, thay chữ "nhưng" bằng chữ "và". Không phải "mình thương mẹ nhưng mình giận", mà là "mình thương mẹ, và mình đang giận".', ['~', 35],
        'Cả hai đều thật. Cả hai đều được phép. Bạn đủ rộng để chứa cả hai.', ['~', 35],
        'Bây giờ, hình dung hai bàn tay từ từ chụm lại, ôm cả hai cảm xúc vào lòng, như ôm hai đứa trẻ đang cãi nhau.', ['~', 35],
        'Bạn không cần giải quyết mâu thuẫn ngay hôm nay. Chỉ cần ôm lấy nó một cách dịu dàng.', ['~', 25],
        ...close(p),
      ], { lengths: [6, 9, 12] }),
      day('e5', 'Lòng thương cho chính mình', 'Ba bước tự thương: nhận khổ, ai cũng vậy, dịu dàng với mình.', ['sit', 'lie'], 9, (p) => [
        ...open(p),
        'Ngày cuối của chuỗi này, mình tập một điều rất khó với nhiều người: thương chính mình, như thương một người bạn thân.',
        'Nghĩ tới một điều bạn đang tự trách. Một lỗi lầm, một điều chưa làm tốt.', ['~', 20],
        'Bước một: thừa nhận. Thầm nói: "Đây là một khoảnh khắc khó khăn. Mình đang đau."', ['~', 25],
        'Bước hai: nhớ rằng mình không cô đơn. "Ai cũng có lúc như vậy. Ai cũng có lúc sai, lúc mệt, lúc yếu lòng. Mình là con người."', ['~', 25],
        'Bước ba: dịu dàng. Đặt tay lên ngực, hoặc ôm lấy hai cánh tay mình. "Mong mình được tử tế với chính mình. Mong mình cho mình sự thương yêu mình đang cần."', ['~', 30],
        'Nếu một người bạn thân đến kể với bạn đúng chuyện này, bạn sẽ nói gì với họ? Hãy nói điều đó với chính mình.', ['~', 40],
        'Hình dung bạn lúc còn nhỏ, đang ngồi trước mặt. Đứa trẻ ấy đã cố gắng rất nhiều. Hãy ôm lấy em.', ['~', 40],
        'Bạn đã đi hết chuỗi này. Mỗi khi có cảm xúc khó, hãy nhớ: gọi tên, tìm nó trong cơ thể, cho phép, và ôm lấy nó.',
        ...close(p),
      ], { lengths: [6, 9, 12] }),
    ],
  },
];

// ================= Thiền hẹn giờ có lời dẫn (mục 🪷 Thiền) =================
export function timerScript(patternKey, minutes, posture = 'sit') {
  const P = PATTERNS[patternKey] ?? PATTERNS.calm;
  const head = [...open(posture), `Hôm nay mình thực hành ${P.name}. ${P.hint}`];
  const tail = close(posture);
  const est = (minutes * 60) - 150;
  if (!P.phases) return [...head, 'Không cần đếm gì cả. Chỉ ngồi yên cùng hơi thở tự nhiên.', ['~', Math.max(30, est)], ...tail];
  const ph = P.phases.map((x) => x[1]);
  const [i, a, o, b] = P.phases.length === 4 ? ph : P.phases.length === 3 ? [ph[0], ph[1], ph[2], 0] : [ph[0], 0, ph[1], 0];
  const cyc = i + a + o + b;
  const total = Math.max(3, Math.round(est / cyc));
  const chunk = Math.max(4, Math.round(110 / cyc));
  const out = [...head, 'Vài vòng đầu mình đọc nhịp cùng bạn. Sau đó, tiếng ngân đi lên là hít vào, đi xuống là thở ra.'];
  const lines = ['Rất tốt. Tiếp tục theo nhịp.', 'Nếu tâm trí trôi đi, nhẹ nhàng quay về tiếng ngân và hơi thở.', 'Thả lỏng vai, thả lỏng quai hàm. Tiếp tục.', 'Bạn đang làm rất tốt.'];
  for (let done = 0, k = 0; done < total; k++) {
    const n = Math.min(chunk, total - done);
    out.push(['br', n, i, a, o, b, k === 0 ? 3 : 0]);
    done += n;
    if (done < total) out.push(lines[k % lines.length]);
  }
  return [...out, ...tail];
}

// Gợi ý theo cảm xúc lúc này (người đồng hành).
export const CHECKIN = [
  { k: 'stress', l: '😰 Căng thẳng, lo âu', say: 'Mình nghe bạn. Khi căng thẳng, cơ thể như đang bật báo động. Thở ra dài là cách nhanh nhất để tắt nó. Thử 3 phút thôi nhé.', picks: ['sigh', '54321', 'e3'] },
  { k: 'angry', l: '😤 Bực bội, drama', say: 'Bực là phản ứng tự nhiên khi ranh giới của mình bị chạm vào. Trước khi trả lời ai, hãy dừng lại một phút. Sau đó mình gỡ rối cùng nhau.', picks: ['stop', 'e3', 'e4'] },
  { k: 'tired', l: '😮‍💨 Mệt, kiệt sức', say: 'Bạn đã gồng nhiều rồi. Lúc này cơ thể cần được nghỉ hơn là cần cố thêm. Nằm xuống và để mình dẫn bạn thả lỏng.', picks: ['body', 'b3', 'breath'] },
  { k: 'scatter', l: '😵‍💫 Rối, khó tập trung', say: 'Đầu óc nhiều tab quá thì mình đóng bớt. Vài phút neo vào một điểm sẽ giúp bạn rõ ràng lại.', picks: ['m5', 'f1', 'stop'] },
  { k: 'sad', l: '😢 Buồn, tủi thân', say: 'Buồn cũng được. Bạn không cần phải vui ngay. Mình ở cạnh bạn, và mình sẽ cùng ôm lấy nỗi buồn này thật dịu dàng.', picks: ['e5', 'e2', 'kind'] },
  { k: 'mixed', l: '🌗 Cảm xúc lẫn lộn', say: 'Vừa thế này vừa thế kia là chuyện rất con người. Mình không cần chọn một. Hãy để cả hai cùng có mặt.', picks: ['e4', 'e1', 'e3'] },
  { k: 'sleep', l: '🌙 Khó ngủ', say: 'Tắt đèn, nằm xuống, để điện thoại cạnh gối. Bạn không cần cố ngủ, chỉ cần nghỉ. Giấc ngủ sẽ tự đến.', picks: ['sleep', 'p4', 'body'] },
  { k: 'period', l: '🌸 Đang tới kỳ', say: 'Những ngày này cơ thể vất vả lắm. Hãy chườm ấm, uống nước ấm, và cho phép mình chậm lại. Mình dẫn bạn thở cho dịu nhé.', picks: ['p1', 'p2', 'p3'] },
  { k: 'ok', l: '🙂 Khá ổn', say: 'Thật vui khi nghe vậy. Lúc ổn là lúc tốt nhất để luyện tập, như tập bơi khi nước lặng.', picks: ['f1', 'm2', 'kind'] },
];

// Tra bài theo id (bài lẻ hoặc 1 ngày trong chuỗi).
export function findSession(id) {
  const p = PRACTICES.find((x) => x.id === id); if (p) return { s: p, series: null, dayIdx: -1 };
  for (const se of SERIES) { const i = se.days.findIndex((d) => d.id === id); if (i >= 0) return { s: se.days[i], series: se, dayIdx: i }; }
  return null;
}
