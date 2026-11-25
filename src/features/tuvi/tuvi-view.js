// P56: màn Tử vi — hồ sơ (mình, chồng…), lá số 12 cung, luận giải từng cung, vận hạn năm & 12 tháng,
// bát tự, thần số học, hợp tuổi vợ chồng, nhờ AI luận giải sâu. Dữ liệu: cài đặt 'tuvi' (đồng bộ).
import { h, mount } from '../../ui/dom.js';
import { subnav } from '../../ui/subnav.js';
import { toast } from '../../ui/toast.js';
import { getSetting, setSetting, entriesByPrefix, del } from '../../core/db.js';
import { notifyChange } from '../../core/events.js';
import { todayKey } from '../../core/time.js';
import { CAN, CHI, GIO, CON_GIAP, solar2lunar, lunar2solar, hanhOf, NAP_AM_NGHIA } from './lunar.js';
import { makeChart, palaceOf, yearFortune, STAR_HANH, CUNG } from './tuvi.js';
import { CUNG_INFO, readPalace, overview, readYear, readMonths, chartText } from './tuvi-text.js';
import { baTu, HANH_INFO, numerology, NUM_INFO, PERSONAL_YEAR, compat } from './tuvi-extra.js';

const DEF = { people: [], sel: null };
const load = async () => ({ ...DEF, ...((await getSetting('tuvi')) ?? {}) });
const save = async (d) => { await setSetting('tuvi', d); notifyChange(); };
let tab = 'chart';
let palaceSel = 'Mệnh';
let year = null;

const pad = (n) => String(n).padStart(2, '0');
const HOUR_OPTS = [['', 'Không rõ giờ'], ...GIO.map((g, i) => [i === 0 ? 0 : i * 2 - 1, g]), [23, 'Tý muộn (23h–24h, tính sang ngày sau)']];
const HANH_CLS = { Kim: 'h-kim', Mộc: 'h-moc', Thủy: 'h-thuy', Hỏa: 'h-hoa', Thổ: 'h-tho' };
// vị trí 12 cung trên lưới 4×4 (hàng, cột)
const GRID = { 5: [1, 1], 6: [1, 2], 7: [1, 3], 8: [1, 4], 4: [2, 1], 9: [2, 4], 3: [3, 1], 10: [3, 4], 2: [4, 1], 1: [4, 2], 0: [4, 3], 11: [4, 4] };

// ---- hồ sơ ----
function editPerson(d, p = null) {
  const v = p ? { ...p } : { id: `u${Date.now().toString(36)}`, name: '', fullName: '', gender: 'nu', date: '', hour: '' };
  let lunar = false;
  const body = h('div', {});
  const dlg = h('dialog', { class: 'sheet', 'aria-label': 'Hồ sơ tử vi' }, body);
  const draw = () => {
    const [ly, lm, ld] = (() => { if (!v.date) return [1990, 1, 1]; const [y, m, dd] = v.date.split('-').map(Number); const l = solar2lunar(dd, m, y); return [l[2], l[1], l[0]]; })();
    mount(body,
      h('h3', {}, p ? '✏️ Sửa hồ sơ' : '➕ Thêm người'),
      h('div', { class: 'form-row' },
        h('label', { class: 'field' }, h('span', {}, 'Tên gọi'), h('input', { class: 'input', value: v.name, maxlength: '30', placeholder: 'Ví dụ: Tôi, Chồng', oninput: (e) => { v.name = e.target.value; } })),
        h('label', { class: 'field' }, h('span', {}, 'Giới tính'), h('select', { class: 'input', onchange: (e) => { v.gender = e.target.value; } }, [['nu', 'Nữ'], ['nam', 'Nam']].map(([k, l]) => h('option', { value: k, selected: v.gender === k }, l))))),
      h('label', { class: 'field' }, h('span', {}, 'Họ tên đầy đủ (cho thần số học, không bắt buộc)'), h('input', { class: 'input', value: v.fullName ?? '', maxlength: '60', oninput: (e) => { v.fullName = e.target.value; } })),
      h('label', { class: 'field-inline small' }, h('input', { type: 'checkbox', checked: lunar, onchange: (e) => { lunar = e.target.checked; draw(); } }), 'Tôi chỉ nhớ ngày sinh âm lịch'),
      lunar ? h('div', { class: 'form-row lunar-in' },
        h('input', { class: 'input num', type: 'number', min: '1', max: '30', value: ld, 'aria-label': 'Ngày âm', name: 'ld' }),
        h('input', { class: 'input num', type: 'number', min: '1', max: '12', value: lm, 'aria-label': 'Tháng âm', name: 'lm' }),
        h('input', { class: 'input num', type: 'number', min: '1900', max: '2100', value: ly, 'aria-label': 'Năm âm', name: 'ly' }),
        h('label', { class: 'field-inline small' }, h('input', { type: 'checkbox', name: 'leap' }), 'tháng nhuận'))
        : h('label', { class: 'field' }, h('span', {}, 'Ngày sinh (dương lịch)'), h('input', { class: 'input', type: 'date', value: v.date, min: '1900-01-01', max: '2100-12-31', onchange: (e) => { v.date = e.target.value; } })),
      h('label', { class: 'field' }, h('span', {}, 'Giờ sinh'), h('select', { class: 'input', onchange: (e) => { v.hour = e.target.value === '' ? '' : +e.target.value; } },
        HOUR_OPTS.map(([k, l]) => h('option', { value: k, selected: String(v.hour) === String(k) }, l)))),
      h('div', { class: 'sheet-actions' },
        p ? h('button', { type: 'button', class: 'chip danger', onclick: async () => { if (!confirm(`Xóa hồ sơ “${p.name}”?`)) return; dlg.close(); d.people = d.people.filter((x) => x.id !== p.id); if (d.sel === p.id) d.sel = d.people[0]?.id ?? null; await save(d); } }, '🗑 Xóa') : null,
        h('span', { class: 'grow' }),
        h('button', { type: 'button', class: 'chip', onclick: () => dlg.close() }, 'Hủy'),
        h('button', {
          type: 'button', class: 'btn', onclick: async () => {
            if (lunar) {
              const q = (n) => +body.querySelector(`[name=${n}]`).value;
              const s = lunar2solar(q('ld'), q('lm'), q('ly'), body.querySelector('[name=leap]').checked);
              if (!s) { toast('Năm đó không có tháng nhuận này'); return; }
              v.date = `${s[2]}-${pad(s[1])}-${pad(s[0])}`;
            }
            if (!v.date) { toast('Cần ngày sinh'); return; }
            v.name = v.name.trim() || (v.gender === 'nam' ? 'Anh ấy' : 'Tôi');
            const i = d.people.findIndex((x) => x.id === v.id);
            if (i >= 0) d.people[i] = v; else d.people.push(v);
            d.sel = v.id; dlg.close(); await save(d);
          },
        }, 'Lưu')));
  };
  draw();
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

// ---- lá số ----
function chartGrid(chart, F) {
  const cells = chart.palaces.map((c) => {
    const [r, col] = GRID[c.chi];
    const marks = [];
    if (F.tieuHan === c) marks.push('Tiểu hạn');
    if (F.thaiTue === c) marks.push('Thái Tuế');
    if (F.dv === c) marks.push('Đại vận');
    return h('button', {
      class: `tv-cell${c.name === palaceSel ? ' on' : ''}${c.name === 'Mệnh' ? ' menh' : ''}`, style: `grid-area:${r}/${col}`,
      onclick: () => { palaceSel = c.name; notifyChange(); }, 'aria-label': `Cung ${c.name}: ${c.main.join(', ') || 'vô chính diệu'}`,
    },
      h('div', { class: 'tv-head' }, h('b', {}, c.name.toUpperCase()), h('span', {}, `${CAN[c.can]} ${CHI[c.chi]}`)),
      h('div', { class: 'tv-main' }, c.main.length ? c.main.map((s) => h('span', { class: HANH_CLS[STAR_HANH[s]] }, s, c.hoa[s] ? h('sup', {}, c.hoa[s].slice(4)) : null)) : h('span', { class: 'muted' }, '(vô chính diệu)')),
      h('div', { class: 'tv-aux' }, c.good.filter((s) => !s.startsWith('Hóa')).map((s) => h('span', { class: 'g' }, s)), c.bad.filter((s) => s !== 'Hóa Kỵ').map((s) => h('span', { class: 'b' }, s)), c.other.map((s) => h('span', {}, s))),
      h('div', { class: 'tv-foot' }, h('span', {}, c.ts), h('span', {}, c.dv ? `${c.dv[0]}` : '')),
      c.tags.length || marks.length ? h('div', { class: 'tv-tags' }, [...c.tags, ...marks].map((t) => h('span', { class: `tag t-${t.replace(/\s/g, '')}` }, t))) : null);
  });
  const p = chart.p;
  return h('div', { class: 'tv-grid' }, cells,
    h('div', { class: 'tv-center', style: 'grid-area:2/2/4/4' },
      h('b', { class: 'tv-name' }, p.name),
      h('div', {}, `${p.date.split('-').reverse().join('/')} · ${chart.knownHour ? `giờ ${CHI[chart.b.hourChi]}` : 'không rõ giờ'}`),
      h('div', {}, `Âm lịch: ${chart.b.ld}/${chart.b.lm}${chart.b.leap ? ' (nhuận)' : ''} ${CAN[chart.b.yc]} ${CHI[chart.b.yk]}`),
      h('div', {}, `${chart.duong ? 'Dương' : 'Âm'} ${chart.male ? 'Nam' : 'Nữ'} · ${chart.cucName}`),
      h('div', {}, `Mệnh: ${chart.banMenh}`),
      h('div', { class: 'muted' }, `Năm xem ${F.year}: ${F.age} tuổi`)));
}

function yearNav() {
  return h('div', { class: 'tv-year' },
    h('button', { class: 'icon-btn', 'aria-label': 'Năm trước', onclick: () => { year -= 1; notifyChange(); } }, '‹'),
    h('b', {}, `Năm ${year} · ${CAN[(year + 6) % 10]} ${CHI[(year + 8) % 12]}`),
    h('button', { class: 'icon-btn', 'aria-label': 'Năm sau', onclick: () => { year += 1; notifyChange(); } }, '›'));
}

// ---- AI: luận giải sâu, tự lưu lại (đồng bộ) để xem lại ngay không phải chờ ----
const TOPIC = {
  all: { label: '🔮 Tổng quan lá số', yearly: false, q: () => 'Hãy luận giải TỔNG QUAN lá số tử vi: tính cách, điểm mạnh/yếu, sự nghiệp, tài lộc, tình duyên – gia đạo, sức khỏe, và lời khuyên sống tốt.' },
  palaces: { label: '🏛 Chi tiết 12 cung', yearly: false, q: () => 'Hãy luận giải LẦN LƯỢT CẢ 12 CUNG của lá số tử vi, mỗi cung 1 đoạn ngắn (sao chính, phụ tinh, ý nghĩa, lời khuyên).' },
  year: { label: '📅 Vận hạn năm', yearly: true, q: (y) => `Hãy luận giải VẬN HẠN NĂM ${y}: đại vận, tiểu hạn, lưu Thái Tuế, lưu tứ hóa; công việc, tiền bạc, tình cảm – gia đình, sức khỏe; việc nên làm/nên tránh.` },
  months: { label: '🗓 Từng tháng', yearly: true, q: (y) => `Hãy luận giải TỪNG THÁNG ÂM LỊCH trong năm ${y} (lưu nguyệt), mỗi tháng 2–3 câu: điểm nhấn, nên làm, cần tránh.` },
  batu: { label: '☯️ Bát tự', yearly: false, q: () => 'Hãy luận giải BÁT TỰ (tứ trụ) này: nhật chủ, thân vượng/nhược, ngũ hành thừa/thiếu, thập thần nổi bật, tính cách, sự nghiệp hợp, cách cân bằng ngũ hành trong đời sống (màu sắc, hướng, thói quen).' },
  num: { label: '🔢 Thần số học', yearly: true, q: (y) => `Hãy luận giải THẦN SỐ HỌC (Pythagoras) từ các con số này: ý nghĩa từng số, điểm mạnh, bài học cuộc đời, sự nghiệp & tình cảm, và năm cá nhân ${y} nên tập trung gì.` },
  couple: { label: '💞 Hợp nhau vợ chồng', yearly: true, q: (y) => `Hãy luận giải HỢP NHAU VỢ CHỒNG của hai lá số: tính cách bổ trợ, điểm dễ va chạm, cung Phu Thê mỗi người, cách vun đắp hôn nhân, và vận chung năm ${y}.` },
};
const PREFIX = 'tuviAI:';
const sigOf = (p) => `${p.date}|${p.hour}|${p.gender}|${p.fullName ?? ''}`;
const aiKey = (p, topic, partner) => `${PREFIX}${p.id}:${topic}${topic === 'couple' && partner ? `-${partner.id}` : ''}:${TOPIC[topic].yearly ? year : '-'}`;
let showKey = null; // bài đang mở
let live = { key: '', text: '', busy: false };

function batuText(p) {
  const b = baTu(p);
  return [`Bát tự của ${p.name} (${p.gender === 'nam' ? 'nam' : 'nữ'}, sinh ${p.date.split('-').reverse().join('/')}${b.knownHour ? '' : ', không rõ giờ'}):`,
    ...b.pillars.map((x) => `- Trụ ${x.label}: ${x.can} ${x.chi} (${x.hanh}) — ${x.tt}`),
    `Ngũ hành: ${Object.entries(b.count).map(([k, n]) => `${k} ${n}`).join(', ')}. Nhật chủ ${b.dmName} (${b.me}), thân ${b.strong ? 'vượng' : 'nhược'}. Gợi ý dụng hành: ${b.useful.join(', ')}.`].join('\n');
}
function numText(p, y) {
  const n = numerology(p, y);
  return `Thần số học của ${p.name}, sinh ${p.date.split('-').reverse().join('/')}${p.fullName ? `, họ tên ${p.fullName}` : ''}: số chủ đạo ${n.life}, số ngày sinh ${n.birthDay}${n.expression ? `, số sứ mệnh ${n.expression}, số linh hồn ${n.soul}, số nhân cách ${n.personality}` : ''}, năm cá nhân ${y}: ${n.personalYear}.`;
}

async function runAi(person, topic, partner, force = false) {
  const key = aiKey(person, topic, partner);
  showKey = key;
  if (!force && (await getSetting(key))?.text) { notifyChange(); return; }
  const { ask, hasKey } = await import('../ai/claude.js');
  if (!(await hasKey())) { toast('Chưa kết nối AI. Vào Cài đặt → Trợ lý AI để nhập khóa.'); return; }
  live = { key, text: '', busy: true }; notifyChange();
  const chart = makeChart(person);
  const data = topic === 'couple' ? `LÁ SỐ 1:\n${chartText(chart, year)}\n\nLÁ SỐ 2:\n${chartText(makeChart(partner), year)}`
    : topic === 'batu' ? batuText(person) : topic === 'num' ? numText(person, year) : chartText(chart, year);
  try {
    const r = await ask({
      system: 'Bạn là một nhà nghiên cứu Tử Vi Đẩu Số, Bát tự, Thần số học và văn hóa phương Đông lâu năm ở Việt Nam. Luận giải bằng tiếng Việt, ấm áp, rõ ràng, có cấu trúc (tiêu đề ngắn, gạch đầu dòng), dựa sát vào dữ liệu được cung cấp (không tự bịa sao/số không có). Giữ thái độ cân bằng: đây là tham khảo để chiêm nghiệm, không phán tuyệt đối, không gieo sợ hãi; với điều xấu thì nêu cách hóa giải bằng hành động tích cực (sống tốt, cẩn trọng, chăm sức khỏe, giữ hòa khí). Không khuyên làm lễ cúng tốn kém. Người xem theo đạo Công giáo — tôn trọng đức tin của họ.',
      messages: [{ role: 'user', content: `${data}\n\n${TOPIC[topic].q(year)}` }],
      maxTokens: 6000, effort: 'medium',
      onText: (t) => { if (live.key === key) { live.text += t; const el = document.querySelector('.tv-ai-live'); if (el) el.textContent = live.text; } },
    });
    const text = r.text || live.text;
    if (text.trim()) {
      await setSetting(key, { text, at: new Date().toISOString(), topic, year: TOPIC[topic].yearly ? year : null, person: person.name, partner: partner?.name ?? null, sig: sigOf(person) + (partner ? `+${sigOf(partner)}` : ''), truncated: !!r.truncated });
      toast('💾 Đã lưu luận giải — lần sau mở ra là có ngay');
    }
    live = { key: '', text: '', busy: false };
  } catch (e) { live = { key, text: `⚠️ ${e.message}`, busy: false }; }
  notifyChange();
}

// Chuyển các bài AI cũ (lưu tạm trên máy) sang kho đồng bộ — làm một lần.
async function migrateOld(people) {
  try {
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const k = localStorage.key(i);
      const m = k?.match(/^tuviAI:([^|]+)\|([a-z]+)\|(\d+)$/);
      if (!m || !TOPIC[m[2]]) continue;
      const p = people.find((x) => x.id === m[1]);
      const nk = `${PREFIX}${m[1]}:${m[2]}:${TOPIC[m[2]].yearly ? m[3] : '-'}`;
      if (p && m[2] !== 'couple' && !(await getSetting(nk))) await setSetting(nk, { text: localStorage.getItem(k), at: new Date().toISOString(), topic: m[2], year: TOPIC[m[2]].yearly ? +m[3] : null, person: p.name, sig: sigOf(p) });
      if (m[2] !== 'couple') localStorage.removeItem(k);
    }
  } catch { /* chế độ riêng tư */ }
}

async function aiCard(person, partner) {
  const saved = (await entriesByPrefix('settings', `${PREFIX}${person.id}:`)).map(([k, v]) => ({ k, ...v })).sort((a, b) => b.at.localeCompare(a.at));
  const has = new Set(saved.map((x) => x.k));
  const topics = Object.keys(TOPIC).filter((t) => t !== 'couple' || partner);
  const fmtAt = (iso) => new Date(iso).toLocaleDateString('vi-VN');
  const title = (x) => `${TOPIC[x.topic]?.label ?? x.topic}${x.year ? ` ${x.year}` : ''}${x.partner ? ` · với ${x.partner}` : ''}`;
  const shown = showKey && showKey.startsWith(`${PREFIX}${person.id}:`) ? saved.find((x) => x.k === showKey) : null;
  const stale = (x) => !x.sig?.startsWith(sigOf(person));
  return h('section', { class: 'card tv-ai' },
    h('h3', {}, '🤖 Nhờ AI luận giải chi tiết'),
    h('p', { class: 'muted small' }, 'Bấm một mục: lần đầu app gửi dữ liệu lá số (tên gọi, ngày giờ sinh, các sao/con số) tới dịch vụ AI bạn đã kết nối; xong sẽ tự lưu (✓) — lần sau bấm là hiện ngay. Mục có năm sẽ lưu riêng cho từng năm.'),
    h('div', { class: 'presets' }, topics.map((t) => {
      const k = aiKey(person, t, partner);
      return h('button', { class: `chip${showKey === k ? ' on' : ''}`, disabled: live.busy, onclick: () => runAi(person, t, partner) }, `${has.has(k) ? '✓ ' : ''}${TOPIC[t].label}${TOPIC[t].yearly ? ` ${year}` : ''}`);
    })),
    live.busy || (live.key && live.key === showKey) ? h('div', { class: 'tv-ai-out tv-ai-live' }, live.text || '⏳ Đang luận giải… (lần đầu hơi lâu, xong sẽ tự lưu)')
      : shown ? h('article', { class: 'tv-ai-saved' },
        h('div', { class: 'tv-ai-meta' }, h('b', {}, title(shown)), h('small', { class: 'muted' }, ` · lưu ngày ${fmtAt(shown.at)}`), h('span', { class: 'grow' }),
          h('button', { class: 'chip', disabled: live.busy, onclick: () => runAi(person, shown.topic, partner, true) }, '🔄 Luận lại'),
          h('button', { class: 'chip', onclick: () => { showKey = null; notifyChange(); } }, 'Thu gọn')),
        stale(shown) ? h('p', { class: 'insight' }, '⚠️ Hồ sơ (ngày/giờ sinh, tên) đã sửa sau lần luận này — bấm “Luận lại” để cập nhật.') : null,
        h('div', { class: 'tv-ai-out' }, shown.text)) : null,
    saved.length ? h('details', { class: 'tv-ai-lib', open: !shown && !live.busy },
      h('summary', {}, `📚 Luận giải đã lưu của ${person.name} (${saved.length})`),
      h('ul', {}, saved.map((x) => h('li', {},
        h('button', { class: 'link-btn', onclick: () => { showKey = x.k; notifyChange(); document.querySelector('.tv-ai')?.scrollIntoView({ behavior: 'smooth' }); } }, title(x)),
        h('small', { class: 'muted' }, ` · ${fmtAt(x.at)}${stale(x) ? ' · ⚠️ hồ sơ đã sửa' : ''}`),
        h('button', { class: 'icon-btn', 'aria-label': `Xóa ${title(x)}`, onclick: async () => { if (!confirm(`Xóa bài “${title(x)}”?`)) return; await del('settings', x.k); if (showKey === x.k) showKey = null; notifyChange(); } }, '🗑'))))) : null);
}

export async function renderTuvi(root) {
  const d = await load();
  year ??= +todayKey().slice(0, 4);
  const person = d.people.find((x) => x.id === d.sel) ?? d.people[0] ?? null;
  await migrateOld(d.people);
  const head = h('div', { class: 'view-head' }, subnav('health', 'tuvi'), h('h2', {}, '🔮 Tử vi · Bát tự · Thần số'),
    h('p', { class: 'muted' }, 'Lập lá số theo cách an sao phổ biến ở Việt Nam để tham khảo, chiêm nghiệm. Vận mệnh còn ở cách mình sống và lựa chọn mỗi ngày 🌿'));
  const people = h('div', { class: 'presets tv-people' },
    d.people.map((x) => h('button', { class: `chip${person && x.id === person.id ? ' on' : ''}`, onclick: async () => { d.sel = x.id; await save(d); } }, `${x.gender === 'nam' ? '👨' : '👩'} ${x.name}`)),
    person ? h('button', { class: 'chip', onclick: () => editPerson(d, person) }, '✏️ Sửa') : null,
    h('button', { class: 'chip', onclick: () => editPerson(d) }, '➕ Thêm người'));
  if (!person) {
    mount(root, head, h('section', { class: 'card tv-empty' }, h('p', {}, 'Thêm hồ sơ của bạn và chồng (ngày sinh, giờ sinh) để lập lá số.'), people));
    return;
  }
  const chart = makeChart(person);
  const F = yearFortune(chart, year);
  const partner = d.people.find((x) => x.id !== person.id && x.gender !== person.gender) ?? d.people.find((x) => x.id !== person.id) ?? null;
  const tabs = [['chart', '🏛 Lá số'], ['year', '📅 Năm & tháng'], ['batu', '☯️ Bát tự'], ['num', '🔢 Thần số học'], ['couple', '💞 Vợ chồng']];
  let content;
  if (tab === 'chart') {
    const c = palaceOf(chart, palaceSel) ?? palaceOf(chart, 'Mệnh');
    content = [
      h('section', { class: 'card' }, overview(chart).map((l) => h('p', {}, l))),
      h('div', { class: 'tv-wrap' }, chartGrid(chart, F)),
      h('p', { class: 'muted small' }, 'Bấm vào một cung để xem luận giải. Chữ màu theo ngũ hành của sao; chữ nhỏ là phụ tinh (xanh: cát tinh, đỏ: sát tinh); Lộc/Quyền/Khoa/Kỵ ghi nhỏ cạnh sao; số góc dưới là tuổi bắt đầu đại vận.'),
      h('section', { class: 'card' }, h('h3', {}, `🏛 Cung ${c.name} — ${CUNG_INFO[c.name][0]}`), readPalace(chart, c).map((l) => h('p', {}, l)),
        h('div', { class: 'presets' }, CUNG.map((n) => h('button', { class: `chip${n === c.name ? ' on' : ''}`, onclick: () => { palaceSel = n; notifyChange(); } }, n)))),
    ];
  } else if (tab === 'year') {
    const { lines } = readYear(chart, year);
    const months = readMonths(chart, year);
    const now = (() => { const [y, m, dd] = todayKey().split('-').map(Number); return solar2lunar(dd, m, y); })();
    content = [
      yearNav(),
      h('section', { class: 'card' }, h('h3', {}, `📅 Vận hạn năm ${year}`), lines.map((l) => h('p', {}, l))),
      h('section', { class: 'card' }, h('h3', {}, '🗓 Từng tháng (âm lịch)'),
        h('ul', { class: 'tv-months' }, months.map((m) => h('li', { class: `tv-m ${m.tone}${now[2] === year && now[1] === m.month ? ' now' : ''}` },
          h('b', {}, `Tháng ${m.month}`), h('span', { class: 'tv-m-cung' }, `cung ${m.c.name}`),
          h('p', {}, m.text), m.stars.length ? h('small', { class: 'muted' }, m.stars.join(' · ')) : null)))),
    ];
  } else if (tab === 'batu') {
    const b = baTu(person);
    const max = Math.max(...Object.values(b.count), 1);
    content = [h('section', { class: 'card' },
      h('h3', {}, '☯️ Tứ trụ (bát tự)'),
      h('div', { class: 'tv-pillars' }, b.pillars.map((p) => h('div', { class: 'tv-pillar' }, h('small', {}, p.label), h('b', { class: HANH_CLS[p.hanh.split(' / ')[0]] }, p.can), h('b', { class: HANH_CLS[p.hanh.split(' / ')[1]] }, p.chi), h('small', { class: 'muted' }, p.hanh), h('small', {}, p.tt)))),
      b.knownHour ? null : h('p', { class: 'muted small' }, 'Chưa có giờ sinh nên chỉ có 3 trụ.'),
      h('h4', {}, 'Ngũ hành trong tứ trụ'),
      h('div', { class: 'tv-bars' }, Object.entries(b.count).map(([k, n]) => h('div', { class: 'tv-bar' }, h('span', {}, k), h('div', { class: 'progress' }, h('span', { class: HANH_CLS[k], style: `width:${(n / max) * 100}%` })), h('b', {}, n)))),
      h('p', {}, `Nhật chủ ${b.dmName} (hành ${b.me}) — ${HANH_INFO[b.me].trait}. Thân ${b.strong ? 'vượng (nhiều lực hỗ trợ)' : 'nhược (ít lực hỗ trợ)'}.`),
      b.missing.length ? h('p', {}, `Tứ trụ thiếu hành ${b.missing.join(', ')}.`) : null,
      h('p', {}, `Gợi ý cân bằng: nên bổ sung hành ${b.useful.join(' và ')} — màu ${b.useful.map((k) => HANH_INFO[k].color).join('; ')}; hướng ${b.useful.map((k) => HANH_INFO[k].dir).join(', ')}; nghề hợp: ${HANH_INFO[b.useful[0]].job}.`),
      h('p', { class: 'muted small' }, 'Tháng và năm trong bát tự tính theo tiết khí (năm mới bắt đầu từ Lập Xuân), nên có thể khác năm âm lịch nếu sinh gần Tết.'))];
  } else if (tab === 'num') {
    const n = numerology(person, year);
    const card = (label, num, extra) => h('div', { class: 'tv-num' }, h('b', { class: 'tv-num-n' }, num), h('div', {}, h('b', {}, label), h('p', {}, NUM_INFO[num] ? `${NUM_INFO[num][0]}: ${NUM_INFO[num][1]}. Bài học: ${NUM_INFO[num][2]}.` : ''), extra ?? null));
    content = [h('section', { class: 'card' },
      h('h3', {}, '🔢 Thần số học'),
      card('Số chủ đạo (đường đời)', n.life),
      card('Số ngày sinh', n.birthDay),
      n.expression ? card('Số sứ mệnh (từ họ tên)', n.expression) : null,
      n.soul ? card('Số linh hồn (nguyên âm)', n.soul) : null,
      n.personality ? card('Số nhân cách (phụ âm)', n.personality) : null,
      !person.fullName ? h('p', { class: 'muted small' }, 'Thêm họ tên đầy đủ trong ✏️ Sửa để xem số sứ mệnh, linh hồn, nhân cách.') : null,
      h('div', { class: 'tv-num' }, h('b', { class: 'tv-num-n' }, n.personalYear), h('div', {}, h('b', {}, `Năm cá nhân ${year}`), h('p', {}, PERSONAL_YEAR[n.personalYear]))),
      yearNav())];
  } else {
    content = partner ? (() => {
      const cp = compat(person, partner);
      return [h('section', { class: 'card' },
        h('h3', {}, `💞 ${person.name} (tuổi ${CON_GIAP[makeChart(person).b.yk]}) & ${partner.name} (tuổi ${CON_GIAP[makeChart(partner).b.yk]})`),
        h('div', { class: 'tv-score' }, h('b', {}, `${cp.score}/10`), h('span', {}, cp.score >= 7 ? 'Khá hợp' : cp.score >= 5 ? 'Bình hòa' : 'Cần nhiều vun đắp')),
        h('ul', { class: 'tv-compat' }, cp.items.map(([k, t]) => h('li', { class: k }, t))),
        h('p', { class: 'muted small' }, 'Hợp hay khắc chỉ là một góc nhìn: hôn nhân bền nhờ yêu thương, tôn trọng và cùng nhau cố gắng.'),
        h('button', { class: 'btn', disabled: live.busy, onclick: () => runAi(person, 'couple', partner) }, '🔮 Nhờ AI luận giải hợp nhau (xem ở khung AI bên dưới)'))];
    })() : [h('section', { class: 'card' }, h('p', {}, 'Thêm hồ sơ của chồng để xem hợp tuổi.'))];
  }
  mount(root, head, people,
    h('div', { class: 'segmented tv-tabs', role: 'tablist' }, tabs.map(([k, l]) => h('button', { class: tab === k ? 'on' : null, role: 'tab', 'aria-selected': String(tab === k), onclick: () => { tab = k; notifyChange(); } }, l))),
    content,
    await aiCard(person, partner),
    h('p', { class: 'muted small' }, `Bản mệnh ${chart.banMenh}: ${NAP_AM_NGHIA[chart.banMenh]}. Hồ sơ lưu trong dữ liệu của bạn và đồng bộ giữa các máy như các mục khác.`));
}
