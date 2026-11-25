// P57: 🔒 Góc riêng — tâm sự chuyện công việc, mã hóa bằng mật khẩu riêng ngay trên máy.
// Đang mở: khóa & nội dung chỉ nằm trong bộ nhớ. Tự khóa khi rời app hoặc không dùng; Esc = khóa + ẩn nhanh.
import { h, mount } from '../../ui/dom.js';
import { subnav } from '../../ui/subnav.js';
import { toast } from '../../ui/toast.js';
import { notifyChange } from '../../core/events.js';
import { getSetting, setSetting } from '../../core/db.js';
import { getMeta, createVault, unlock, loadEntries, saveEntry, deleteEntry, changePass, wipeVault } from './vault-crypto.js';

let key = null; // CryptoKey khi đang mở
let items = []; // các bài đã giải mã (chỉ trong bộ nhớ)
let draft = null; // bài đang viết
let editing = null;
let busy = false;
let lastActive = Date.now();
let hiddenAt = 0;
let openId = null;
let tries = 0;

const FEELS = [['😤', 'Bực'], ['😢', 'Tủi'], ['😰', 'Lo'], ['😮‍💨', 'Mệt'], ['🤯', 'Rối'], ['😶', 'Bất lực']];
const blank = () => ({ text: '', who: '', feels: [], stress: 3, control: '', next: '', resolved: false });
const noLeak = { spellcheck: 'false', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', 'data-gramm': 'false' };

async function prefs() { return { lockMin: 5, ...((await getSetting('vaultPrefs')) ?? {}) }; }

export function lockVault(goAway = false) {
  if (!key && !draft) return;
  key = null; items = []; draft = null; editing = null; openId = null;
  // Xóa ngay nội dung đang hiện (kể cả chữ đang gõ dở) — không đợi màn hình vẽ lại.
  const main = document.getElementById('main');
  if (main && main.querySelector('.vault-editor, .vault-list')) { document.activeElement?.blur?.(); main.replaceChildren(); }
  if (goAway && location.hash === '#vault') location.hash = '#today';
  else notifyChange();
}
// Tự khóa: không thao tác quá N phút, hoặc rời app quá 1 phút.
let timerOn = false;
function startTimers() {
  if (timerOn) return; timerOn = true;
  const touch = () => { lastActive = Date.now(); };
  ['pointerdown', 'keydown', 'input'].forEach((ev) => document.addEventListener(ev, touch, { passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (key && hiddenAt && Date.now() - hiddenAt > 60_000) lockVault();
  });
  window.addEventListener('hashchange', () => { if (key && location.hash !== '#vault') lockVault(); }); // rời góc riêng là khóa
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && key && location.hash === '#vault' && !document.querySelector('dialog[open]')) lockVault(true); });
  setInterval(async () => { if (key && Date.now() - lastActive > (await prefs()).lockMin * 60_000) lockVault(location.hash === '#vault'); }, 15_000);
}

const fmt = (iso) => { const d = new Date(iso); return `${d.getDate()}/${d.getMonth() + 1} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

function securityInfo(open = false) {
  return h('details', { class: 'card vault-info', open },
    h('summary', {}, 'ℹ️ Bảo mật thế nào? (nên đọc)'),
    h('ul', { class: 'small' },
      h('li', {}, '✅ Mọi chữ bạn viết được mã hóa AES-256 ngay trên máy bằng mật khẩu của bạn, rồi mới lưu và đồng bộ. Wifi công ty, máy chủ đồng bộ, file sao lưu chỉ thấy một chuỗi ký tự vô nghĩa.'),
      h('li', {}, '✅ Mật khẩu không lưu ở đâu và không gửi đi đâu. Góc này không bao giờ gửi nội dung cho AI.'),
      h('li', {}, '✅ Tự khóa khi không dùng hoặc khi chuyển sang app khác quá 1 phút. Bấm Esc hoặc nút 🙈 để khóa và ẩn ngay.'),
      h('li', {}, '⚠️ IT vẫn có thể biết bạn mở trang web này (tên trang), chỉ không đọc được nội dung.'),
      h('li', {}, '⚠️ Không có app nào chống được phần mềm theo dõi cài sẵn trên máy công ty (chụp màn hình, ghi phím): nó có thể thấy lúc bạn đang gõ hoặc đang đọc. An toàn nhất: viết và đọc trên điện thoại riêng, dùng 4G; trên máy công ty thì đừng mở góc này.'),
      h('li', {}, '⚠️ Quên mật khẩu là mất hết — không ai khôi phục được, kể cả mình. Hãy chọn câu dễ nhớ với bạn mà người khác không đoán được.')));
}

function setupView(root) {
  let ack = false;
  const p1 = h('input', { class: 'input', type: 'password', minlength: '8', placeholder: 'Mật khẩu (ít nhất 8 ký tự)', ...noLeak, 'aria-label': 'Mật khẩu' });
  const p2 = h('input', { class: 'input', type: 'password', placeholder: 'Nhập lại mật khẩu', ...noLeak, 'aria-label': 'Nhập lại mật khẩu' });
  mount(root, head(),
    h('section', { class: 'card vault-lock' },
      h('div', { class: 'vault-ic' }, '🔐'),
      h('h3', {}, 'Tạo mật khẩu cho Góc riêng'),
      h('p', { class: 'muted small' }, 'Mật khẩu này riêng cho góc tâm sự, khác với đăng nhập app. Gợi ý: một câu ngắn, ví dụ “mèo-mập-ăn-3-cá-mỗi-sáng”.'),
      p1, p2,
      h('label', { class: 'field-inline small' }, h('input', { type: 'checkbox', onchange: (e) => { ack = e.target.checked; } }), 'Mình hiểu: quên mật khẩu là mất hết nội dung.'),
      h('button', {
        class: 'btn', onclick: async () => {
          if (p1.value.length < 8) { toast('Mật khẩu cần ít nhất 8 ký tự'); return; }
          if (p1.value !== p2.value) { toast('Hai lần nhập chưa giống nhau'); return; }
          if (!ack) { toast('Đánh dấu ô “Mình hiểu…” trước nhé'); return; }
          const pass = p1.value; p1.value = ''; p2.value = ''; document.activeElement?.blur?.();
          busy = true; notifyChange();
          key = await createVault(pass); items = []; busy = false; lastActive = Date.now();
          toast('🔐 Đã tạo Góc riêng');
          notifyChange();
        },
      }, busy ? 'Đang tạo khóa…' : 'Tạo & mở')),
    securityInfo(true));
}

function lockView(root) {
  const pw = h('input', { class: 'input', type: 'password', placeholder: 'Mật khẩu Góc riêng', ...noLeak, 'aria-label': 'Mật khẩu' });
  const go = async () => {
    const pass = pw.value;
    if (!pass) return;
    pw.value = ''; pw.blur(); // xóa khỏi ô nhập (để màn hình vẽ lại được và không giữ mật khẩu trên trang)
    busy = true; notifyChange();
    await new Promise((r) => setTimeout(r, Math.min(tries, 5) * 600)); // chậm dần khi đoán sai nhiều
    const k = await unlock(pass);
    busy = false;
    if (!k) { tries += 1; toast('Sai mật khẩu'); notifyChange(); return; }
    tries = 0; key = k; items = await loadEntries(k); lastActive = Date.now();
    notifyChange();
  };
  mount(root, head(),
    h('section', { class: 'card vault-lock' },
      h('div', { class: 'vault-ic' }, '🔒'),
      h('h3', {}, 'Góc riêng đang khóa'),
      h('form', { class: 'vault-unlock', onsubmit: (e) => { e.preventDefault(); go(); } }, pw, h('button', { class: 'btn', type: 'submit', disabled: busy }, busy ? 'Đang mở…' : 'Mở khóa'))),
    securityInfo());
  setTimeout(() => pw.focus(), 50);
}

function head() {
  return h('div', { class: 'view-head' }, subnav('journal', 'vault'), h('h2', {}, '🔒 Góc riêng'),
    h('p', { class: 'muted' }, 'Chỗ xả hết chuyện ấm ức ở chỗ làm — chỉ mình bạn đọc được.'));
}

// Xóa chữ trong ô viết (để app không tự chép lại chữ cũ khi vẽ lại màn hình).
function clearEditor() {
  document.querySelectorAll('.vault-editor textarea, .vault-editor input:not([type=range])').forEach((el) => { el.defaultValue = ''; el.value = ''; });
  document.activeElement?.blur?.();
}
function editor(d, onSave) {
  const set = (k) => (e) => { d[k] = e.target.value; };
  return h('section', { class: 'card vault-editor' },
    h('h3', {}, editing ? '✏️ Sửa' : '💭 Hôm nay có chuyện gì?'),
    h('textarea', { class: 'input vault-text', rows: '6', placeholder: 'Cứ viết thẳng ra, không ai đọc đâu. Chuyện gì đã xảy ra?', oninput: set('text'), ...noLeak }, d.text),
    h('div', { class: 'form-row' },
      h('label', { class: 'field' }, h('span', {}, 'Liên quan tới ai'), h('input', { class: 'input', value: d.who, maxlength: '60', placeholder: 'Ví dụ: sếp, chị A, team B', oninput: set('who'), ...noLeak })),
      h('label', { class: 'field' }, h('span', {}, `Mức căng thẳng: ${d.stress}/5`), h('input', { type: 'range', min: '1', max: '5', value: d.stress, oninput: (e) => { d.stress = +e.target.value; e.target.previousSibling.textContent = `Mức căng thẳng: ${d.stress}/5`; } }))),
    h('div', { class: 'presets' }, FEELS.map(([ic, l]) => h('button', { type: 'button', class: `chip${d.feels.includes(l) ? ' on' : ''}`, onclick: (e) => { d.feels = d.feels.includes(l) ? d.feels.filter((x) => x !== l) : [...d.feels, l]; e.currentTarget.classList.toggle('on'); } }, `${ic} ${l}`))),
    h('details', { class: 'vault-guide', open: !!(d.control || d.next) },
      h('summary', {}, '🧭 Gỡ rối một chút (không bắt buộc)'),
      h('label', { class: 'field' }, h('span', {}, 'Điều gì nằm trong tầm tay mình?'), h('textarea', { class: 'input', rows: '2', oninput: set('control'), ...noLeak }, d.control)),
      h('label', { class: 'field' }, h('span', {}, 'Bước nhỏ tiếp theo (nói chuyện, ghi bằng chứng, mặc kệ, tìm hỗ trợ…)'), h('textarea', { class: 'input', rows: '2', oninput: set('next'), ...noLeak }, d.next))),
    h('div', { class: 'sheet-actions' },
      editing ? h('button', { class: 'chip', onclick: () => { clearEditor(); editing = null; draft = null; notifyChange(); } }, 'Hủy') : h('button', {
        class: 'chip', title: 'Không lưu gì cả — viết ra cho nhẹ lòng rồi bỏ đi',
        onclick: (e) => {
          if (!d.text.trim()) return;
          const box = e.currentTarget.closest('.vault-editor'); box.classList.add('burn');
          setTimeout(() => { clearEditor(); draft = blank(); notifyChange(); toast('🔥 Đã đốt. Nhẹ lòng hơn chưa?'); }, 900);
        },
      }, '🔥 Viết xong rồi đốt'),
      h('span', { class: 'grow' }),
      h('button', { class: 'btn', onclick: onSave }, '🔒 Lưu mã hóa')));
}

async function unlockedView(root) {
  const pr = await prefs();
  draft ??= blank();
  items = await loadEntries(key); // đọc lại mỗi lần vẽ (có thể vừa đồng bộ bài từ máy khác)
  const save = async () => {
    const d = draft;
    if (!d.text.trim()) { toast('Viết vài chữ đã nhé'); return; }
    const now = new Date().toISOString();
    const e = { ...d, createdAt: d.createdAt ?? now, updatedAt: now };
    e.id = await saveEntry(key, e);
    items = [e, ...items.filter((x) => x.id !== e.id)].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    editing = null; draft = blank(); clearEditor();
    toast('🔒 Đã lưu (mã hóa)');
    notifyChange();
  };
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const recent = items.filter((e) => e.createdAt >= since);
  const whoCount = {};
  for (const e of recent) for (const w of (e.who || '').split(/[,;]/).map((x) => x.trim()).filter(Boolean)) whoCount[w] = (whoCount[w] ?? 0) + 1;
  const topWho = Object.entries(whoCount).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const avg = recent.length ? (recent.reduce((a, e) => a + (e.stress ?? 3), 0) / recent.length).toFixed(1) : null;
  const open = items.filter((e) => !e.resolved);

  mount(root,
    h('div', { class: 'view-head' }, subnav('journal', 'vault'),
      h('div', { class: 'vault-top' }, h('h2', {}, '🔓 Góc riêng'), h('span', { class: 'grow' }),
        h('button', { class: 'chip', title: 'Khóa và chuyển sang màn Hôm nay (phím Esc)', onclick: () => lockVault(true) }, '🙈 Ẩn nhanh'),
        h('button', { class: 'btn', onclick: () => lockVault() }, '🔒 Khóa')),
      h('p', { class: 'muted small' }, `Tự khóa sau ${pr.lockMin} phút không dùng · Esc = khóa & ẩn ngay`)),
    editor(draft, save),
    recent.length ? h('section', { class: 'card' },
      h('h3', {}, '📊 30 ngày qua'),
      h('p', {}, `${recent.length} lần tâm sự · căng thẳng trung bình ${avg}/5 · ${open.length} chuyện chưa qua`),
      topWho.length ? h('p', { class: 'small' }, `Hay liên quan: ${topWho.map(([w, n]) => `${w} (${n})`).join(', ')}`) : null,
      avg >= 4 ? h('p', { class: 'insight' }, '💛 Dạo này bạn chịu áp lực nhiều. Nếu kéo dài, thử nói chuyện với người tin cậy, chuyên gia tâm lý, hoặc tìm hỗ trợ từ phòng nhân sự/công đoàn khi cần.') : null) : null,
    h('section', { class: 'card' },
      h('h3', {}, `📒 Đã viết (${items.length})`),
      items.length ? h('ul', { class: 'vault-list' }, items.map((e) => {
        const isOpen = openId === e.id;
        return h('li', { class: `vault-item${e.resolved ? ' done' : ''}` },
          h('button', { class: 'vault-item-head', onclick: () => { openId = isOpen ? null : e.id; notifyChange(); } },
            h('span', { class: 'vault-stress', title: `Căng thẳng ${e.stress}/5` }, '●'.repeat(e.stress ?? 3)),
            h('span', { class: 'grow vault-snip' }, (e.text || '').slice(0, 80)),
            h('small', { class: 'muted' }, `${e.who ? `${e.who} · ` : ''}${fmt(e.createdAt)}`)),
          isOpen ? h('div', { class: 'vault-body' },
            h('p', { class: 'vault-full' }, e.text),
            e.feels?.length ? h('p', { class: 'small' }, `Cảm xúc: ${e.feels.join(', ')}`) : null,
            e.control ? h('p', { class: 'small' }, `🧭 Trong tầm tay: ${e.control}`) : null,
            e.next ? h('p', { class: 'small' }, `👣 Bước tiếp: ${e.next}`) : null,
            h('div', { class: 'presets' },
              h('button', { class: 'chip', onclick: async () => { e.resolved = !e.resolved; await saveEntry(key, e); toast(e.resolved ? '🌤 Chuyện này đã qua' : 'Mở lại'); notifyChange(); } }, e.resolved ? '↺ Chưa qua' : '🌤 Đã qua rồi'),
              h('button', { class: 'chip', onclick: () => { editing = e.id; draft = { ...e }; window.scrollTo({ top: 0, behavior: 'smooth' }); notifyChange(); } }, '✏️ Sửa'),
              h('button', { class: 'chip danger', onclick: async () => { if (!confirm('Xóa hẳn bài này?')) return; await deleteEntry(e.id); items = items.filter((x) => x.id !== e.id); notifyChange(); } }, '🗑 Xóa'))) : null);
      })) : h('p', { class: 'muted small' }, 'Chưa có gì. Viết thử một chuyện nhỏ hôm nay nhé.')),
    h('details', { class: 'card' },
      h('summary', {}, '⚙️ Cài đặt Góc riêng'),
      h('label', { class: 'field-inline small' }, 'Tự khóa sau',
        h('select', { class: 'input', onchange: async (e) => { await setSetting('vaultPrefs', { ...pr, lockMin: +e.target.value }); notifyChange(); } },
          [1, 3, 5, 15].map((n) => h('option', { value: n, selected: pr.lockMin === n }, `${n} phút`)))),
      h('div', { class: 'presets' },
        h('button', { class: 'chip', onclick: () => changePassDialog() }, '🔑 Đổi mật khẩu'),
        h('button', { class: 'chip danger', onclick: async () => { if (!confirm('Xóa TOÀN BỘ Góc riêng (mọi bài và mật khẩu)? Không hoàn tác được.')) return; if (prompt('Gõ XOA để xác nhận') !== 'XOA') return; await wipeVault(); lockVault(); toast('Đã xóa Góc riêng'); } }, '🗑 Xóa toàn bộ'))),
    securityInfo());
}

function changePassDialog() {
  const a = h('input', { class: 'input', type: 'password', placeholder: 'Mật khẩu mới (≥ 8 ký tự)', ...noLeak });
  const b = h('input', { class: 'input', type: 'password', placeholder: 'Nhập lại', ...noLeak });
  const dlg = h('dialog', { class: 'sheet', 'aria-label': 'Đổi mật khẩu' },
    h('h3', {}, '🔑 Đổi mật khẩu Góc riêng'), a, b,
    h('div', { class: 'sheet-actions' }, h('span', { class: 'grow' }),
      h('button', { class: 'chip', onclick: () => dlg.close() }, 'Hủy'),
      h('button', { class: 'btn', onclick: async () => {
        if (a.value.length < 8 || a.value !== b.value) { toast('Mật khẩu ≥ 8 ký tự và hai lần phải giống nhau'); return; }
        const pass = a.value; a.value = ''; b.value = ''; dlg.close(); key = await changePass(key, pass); toast('🔑 Đã đổi mật khẩu, mọi bài đã mã hóa lại');
      } }, 'Đổi')));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg); dlg.showModal(); a.focus();
}

export async function renderVault(root) {
  startTimers();
  const meta = await getMeta();
  if (!meta) { key = null; setupView(root); return; }
  if (!key) { lockView(root); return; }
  await unlockedView(root);
}
