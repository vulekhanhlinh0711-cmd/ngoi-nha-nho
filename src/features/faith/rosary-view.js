// P55: Đọc kinh Mân Côi — chọn mầu nhiệm theo ngày, lần từng hạt trên tràng chuỗi, lời kinh hiện theo từng hạt,
// ý chỉ cầu nguyện, ghi lại những ngày đã đọc. Dữ liệu: cài đặt 'rosary' (đồng bộ); vị trí đang đọc lưu trên máy.
import { h, mount } from '../../ui/dom.js';
import { subnav } from '../../ui/subnav.js';
import { toast } from '../../ui/toast.js';
import { getSetting, setSetting } from '../../core/db.js';
import { logEvent, notifyChange } from '../../core/events.js';
import { todayKey } from '../../core/time.js';
import { addDays, toDate } from '../../core/dates.js';
import { PRAYERS, MYSTERIES, SET_ORDER, setForDay, buildSteps } from './rosary-data.js';

const DEF = { days: {}, intention: '', full: true, buzz: true };
const data = async () => ({ ...DEF, ...((await getSetting('rosary')) ?? {}) });
const save = async (d) => { await setSetting('rosary', d); notifyChange(); };

const LS = 'rosaryPos';
const loadPos = () => { try { return JSON.parse(localStorage.getItem(LS) ?? 'null'); } catch { return null; } };
const savePos = (p) => { try { if (p) localStorage.setItem(LS, JSON.stringify(p)); else localStorage.removeItem(LS); } catch { /* chế độ riêng tư */ } };

let pickedSet = null; // bộ mầu nhiệm người dùng tự chọn (mặc định theo ngày)
let run = null; // { set, i, steps }

function streakOf(days, today) {
  let n = 0; let d = days[today] ? today : addDays(today, -1);
  while (days[d]) { n += 1; d = addDays(d, -1); }
  return n;
}

// ---- tràng chuỗi (SVG) ----
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
function beadLayout() {
  const pos = {}; const cx = 100; const cy = 92; const r = 78; const gap = 13;
  const ring = [];
  for (let d = 0; d < 5; d += 1) { ring.push(`B${d}`); for (let i = 0; i < 10; i += 1) ring.push(`S${d}-${i}`); }
  ring.forEach((id, k) => {
    const th = ((90 + gap + (k * (360 - 2 * gap)) / (ring.length - 1)) * Math.PI) / 180;
    pos[id] = [cx + r * Math.cos(th), cy + r * Math.sin(th), id.startsWith('B') ? 5.2 : 3.4];
  });
  pos.medal = [100, 182, 6]; pos.p3 = [100, 199, 3.4]; pos.p2 = [100, 209, 3.4]; pos.p1 = [100, 219, 3.4]; pos.p0 = [100, 232, 5.2]; pos.cross = [100, 252, 0];
  return { pos, ring };
}
const LAYOUT = beadLayout();

function beadsSvg(steps, i, onTap) {
  const { pos, ring } = LAYOUT;
  const passed = new Set(steps.slice(0, i).map((s) => s.bead));
  const cur = steps[i]?.bead;
  const el = svg('svg', { viewBox: '0 0 200 270', class: 'rosary-beads', role: 'img', 'aria-label': `Tràng hạt: đang ở bước ${i + 1}/${steps.length}` });
  // dây chuỗi
  const pts = ring.map((id) => pos[id]);
  el.append(svg('path', { d: `M100 182 L${pts[0][0]} ${pts[0][1]} ${pts.map((p) => `L${p[0]} ${p[1]}`).join(' ')} L100 182 L100 252`, class: 'rb-cord' }));
  for (const id of [...ring, 'p3', 'p2', 'p1', 'p0']) {
    const [x, y, r] = pos[id];
    el.append(svg('circle', { cx: x, cy: y, r: id === cur ? r + 1.6 : r, class: `rb${id.startsWith('B') || id === 'p0' ? ' big' : ''}${passed.has(id) ? ' done' : ''}${id === cur ? ' cur' : ''}` }));
  }
  // ảnh đeo (medal) + thánh giá
  el.append(svg('path', { d: 'M100 175 l7 7 l-7 8 l-7 -8 z', class: `rb-medal${cur === 'medal' ? ' cur' : passed.has('medal') ? ' done' : ''}` }));
  el.append(svg('path', { d: 'M97.5 240 h5 v6 h6 v5 h-6 v13 h-5 v-13 h-6 v-5 h6 z', class: `rb-cross${cur === 'cross' ? ' cur' : passed.has('cross') ? ' done' : ''}` }));
  el.addEventListener('click', onTap);
  return el;
}

// ---- màn đang đọc ----
function prayerPanel(d, steps, i) {
  const s = steps[i];
  const P = s.p ? PRAYERS[s.p] : null;
  const M = MYSTERIES[run.set];
  const decade = s.d != null ? M.items[s.d] : null;
  return h('div', { class: 'rosary-panel', 'aria-live': 'polite' },
    h('div', { class: 'rp-top' }, h('span', { class: 'meta-chip' }, s.label), h('span', { class: 'muted small' }, `${i + 1}/${steps.length}`)),
    h('div', { class: 'progress thin' }, h('span', { style: `width:${Math.round(((i + 1) / steps.length) * 100)}%` })),
    s.kind === 'mystery'
      ? h('div', { class: 'rp-mystery' },
        h('p', { class: 'rp-myst-title' }, s.title),
        h('p', { class: 'rp-fruit' }, s.fruit),
        s.ref ? h('p', { class: 'muted small' }, `📖 Đọc thêm: ${s.ref}`) : null,
        h('p', { class: 'muted small' }, 'Dừng lại giây lát, suy gẫm mầu nhiệm này rồi bấm “Tiếp”.'))
      : [
        decade && !s.after ? h('p', { class: 'rp-remind' }, `${M.icon} ${decade[0]}`) : null,
        h('h3', { class: 'rp-name' }, P.name, s.note ? h('small', {}, ` · ${s.note}`) : null),
        d.full || s.p !== 'hailMary' ? h('p', { class: 'rp-text' }, P.text) : h('p', { class: 'muted small' }, '(Đọc thầm Kinh Kính Mừng)'),
      ]);
}

async function step(n) {
  const d = await data();
  const next = run.i + n;
  if (next < 0) return;
  if (next >= run.steps.length) { await finish(d); return; }
  run.i = next;
  savePos({ day: todayKey(), set: run.set, i: run.i });
  if (d.buzz && n > 0) try { navigator.vibrate?.(12); } catch { /* không hỗ trợ */ }
  notifyChange();
}
async function finish(d) {
  const today = todayKey();
  d.days = { ...d.days, [today]: (d.days[today] ?? 0) + 1 };
  await logEvent('rosary_done', { set: run.set, day: today });
  run = null; savePos(null);
  await save(d);
  toast(`🙏 Đã đọc xong chuỗi Mân Côi${d.intention ? ' — dâng ý chỉ của bạn lên Mẹ' : ''}. Tạ ơn Chúa!`, { duration: 6000 });
}

export async function renderRosary(root) {
  const d = await data();
  const today = todayKey();
  const wd = toDate(today).getDay();
  const todaySet = setForDay(wd);
  if (!run) {
    const p = loadPos();
    if (p && p.day === today && MYSTERIES[p.set]) run = { set: p.set, i: p.i, steps: buildSteps(p.set), resumed: true };
  }
  const setKey = pickedSet ?? todaySet;
  const month = today.slice(0, 7);
  const monthCount = Object.entries(d.days).filter(([k]) => k.startsWith(month)).reduce((a, [, n]) => a + n, 0);
  const mo = +today.slice(5, 7);

  if (run) {
    const { steps, i } = run;
    const onKey = (e) => { if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft') step(-1); };
    mount(root,
      h('div', { class: 'view-head' }, subnav('health', 'rosary'), h('h2', {}, `📿 ${MYSTERIES[run.set].icon} ${MYSTERIES[run.set].name}`),
        d.intention ? h('p', { class: 'muted' }, `🕯 Ý chỉ: ${d.intention}`) : null),
      h('section', { class: 'card rosary-run', tabindex: '0', onkeydown: onKey },
        beadsSvg(steps, i, () => step(1)),
        prayerPanel(d, steps, i),
        h('div', { class: 'rosary-nav' },
          h('button', { class: 'chip', disabled: i === 0, onclick: () => step(-1), 'aria-label': 'Lùi một hạt' }, '‹ Lùi'),
          h('button', { class: 'btn rosary-next', onclick: () => step(1) }, i === steps.length - 1 ? '🙏 Amen — xong' : 'Tiếp ›')),
        h('div', { class: 'rosary-opts' },
          h('label', { class: 'field-inline small' }, h('input', { type: 'checkbox', checked: d.full, onchange: async (e) => save({ ...d, full: e.target.checked }) }), 'Hiện lời Kinh Kính Mừng'),
          h('label', { class: 'field-inline small' }, h('input', { type: 'checkbox', checked: d.buzz, onchange: async (e) => save({ ...d, buzz: e.target.checked }) }), 'Rung nhẹ mỗi hạt'),
          h('button', { class: 'link-btn small', onclick: () => { if (confirm('Dừng chuỗi kinh này? (chưa tính là đã đọc)')) { run = null; savePos(null); notifyChange(); } } }, 'Dừng lại'))),
      h('p', { class: 'muted small' }, 'Mẹo: bấm vào tràng hạt, nút “Tiếp”, hoặc phím → / phím cách để sang hạt kế. Đang đọc dở trong ngày thì mở lại vẫn tiếp tục đúng chỗ.'));
    root.querySelector('.rosary-run')?.focus({ preventScroll: true });
    return;
  }

  const last14 = Array.from({ length: 14 }, (_, k) => addDays(today, k - 13));
  mount(root,
    h('div', { class: 'view-head' }, subnav('health', 'rosary'), h('h2', {}, '📿 Kinh Mân Côi'),
      h('p', { class: 'muted' }, 'Lần hạt cùng Mẹ Maria: suy gẫm cuộc đời Chúa Giêsu qua 5 mầu nhiệm, mỗi mầu nhiệm một chục kinh.')),
    mo === 10 || mo === 5 ? h('p', { class: 'insight' }, mo === 10 ? '🌹 Tháng Mười — tháng Mân Côi. Cùng Hội Thánh siêng năng lần hạt mỗi ngày nhé.' : '🌷 Tháng Năm — tháng Hoa kính Đức Mẹ.') : null,
    h('section', { class: 'card' },
      h('div', { class: 'stat-row' },
        h('div', { class: 'stat' }, h('b', {}, d.days[today] ? `✓ ${d.days[today]} chuỗi` : 'Chưa đọc'), h('span', {}, 'hôm nay')),
        h('div', { class: 'stat' }, h('b', {}, `${streakOf(d.days, today)} ngày`), h('span', {}, 'liên tiếp')),
        h('div', { class: 'stat' }, h('b', {}, `${monthCount} chuỗi`), h('span', {}, 'tháng này'))),
      h('div', { class: 'rosary-days', 'aria-label': '14 ngày gần đây' }, last14.map((k) => h('span', { class: `rd${d.days[k] ? ' on' : ''}${k === today ? ' today' : ''}`, title: `${k.slice(8)}/${k.slice(5, 7)}${d.days[k] ? ' · đã đọc' : ''}` }, d.days[k] ? '🌹' : '·')))),
    h('section', { class: 'card' },
      h('h3', {}, 'Chọn mầu nhiệm'),
      h('div', { class: 'rosary-sets', role: 'radiogroup' }, SET_ORDER.map((k) => {
        const M = MYSTERIES[k];
        return h('button', { class: `rosary-set${k === setKey ? ' on' : ''}`, role: 'radio', 'aria-checked': String(k === setKey), onclick: () => { pickedSet = k; notifyChange(); } },
          h('span', { class: 'rs-ic' }, M.icon), h('b', {}, M.name), h('small', {}, M.dayText), k === todaySet ? h('span', { class: 'meta-chip' }, 'hôm nay') : null);
      })),
      h('ol', { class: 'rosary-list' }, MYSTERIES[setKey].items.map(([t, f]) => h('li', {}, h('b', {}, t), h('span', { class: 'muted small' }, ` — xin ${f}`)))),
      h('label', { class: 'field' }, h('span', {}, '🕯 Ý chỉ cầu nguyện (không bắt buộc)'),
        h('input', { class: 'input', value: d.intention, maxlength: '160', placeholder: 'Ví dụ: cầu cho gia đình bình an, cho chồng con mạnh khỏe…', onchange: (e) => save({ ...d, intention: e.target.value.trim() }) })),
      h('button', { class: 'btn rosary-start', onclick: () => { run = { set: setKey, i: 0, steps: buildSteps(setKey) }; savePos({ day: today, set: setKey, i: 0 }); notifyChange(); } }, `📿 Bắt đầu lần hạt · ${MYSTERIES[setKey].name}`)),
    h('details', { class: 'card' },
      h('summary', {}, '📖 Cách lần hạt & các kinh'),
      h('ol', { class: 'small' },
        h('li', {}, 'Làm Dấu Thánh Giá, đọc Kinh Tin Kính (ở cây Thánh Giá).'),
        h('li', {}, '1 Kinh Lạy Cha, 3 Kinh Kính Mừng (xin lòng tin, cậy, mến), 1 Kinh Sáng Danh.'),
        h('li', {}, 'Mỗi chục: đọc mầu nhiệm (“Thứ nhất thì ngắm…”), 1 Lạy Cha, 10 Kính Mừng, 1 Sáng Danh, lời nguyện Fatima.'),
        h('li', {}, 'Xong 5 chục: Kinh Lạy Nữ Vương, làm Dấu Thánh Giá.')),
      Object.values(PRAYERS).filter((p, i, a) => a.findIndex((x) => x.name === p.name) === i).map((p) => h('details', { class: 'rosary-prayer' }, h('summary', {}, p.name), h('p', { class: 'rp-text' }, p.text)))));
}
