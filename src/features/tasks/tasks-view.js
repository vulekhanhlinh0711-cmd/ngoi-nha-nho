// P13: màn Việc 3 cột (kiểu app to-do gọn gàng):
// trái = danh sách thông minh + project + bộ lọc; giữa = việc nhóm theo ngày/ưu tiên/project; phải = chi tiết việc.
import { h, mount } from '../../ui/dom.js';
import { toast } from '../../ui/toast.js';
import { getAll, getSetting, setSetting } from '../../core/db.js';
import { notifyChange } from '../../core/events.js';
import { todayKey } from '../../core/time.js';
import { addDays, weekStart } from '../../core/dates.js';
import { addTask, updateTask, getTask } from './tasks.js';
import { PRIORITIES, prioOf, REPEATS } from './task-meta.js';
import { taskSubnav } from './task-subnav.js';
import { triage, remove } from './task-actions.js';
import { getProjects, addProject, updateProject, deleteProject, PROJECT_ICONS, PROJECT_COLORS, PROJECT_COLORS_MORE } from './projects.js';
import { pickDate, dueLabel } from './date-picker.js';
import { startFocusOn } from '../focus/focus-actions.js';
import { stepsOf, nextStep, isOpen, addStep, promoteSub, spreadSteps, setWaiting, nudged, gotReply, setFollowUp, dueFollowUp, afterStepDone, review } from './followup.js';
import { rescheduleMany, statusForDay } from './task-actions.js';
import { dateLabel } from '../../core/dates.js';

let prefs = null;
let selectedId = null;
let detailOpen = false; // điện thoại: chi tiết phủ toàn màn
let navOpen = false; // điện thoại: thanh danh sách
const collapsed = new Set(['done']);

const SMART = [
  { key: 'today', icon: '☀️', name: 'Hôm nay' },
  { key: 'next7', icon: '📆', name: '7 ngày tới' },
  { key: 'inbox', icon: '📥', name: 'Inbox' },
  { key: 'waiting', icon: '⏳', name: 'Đang chờ người khác' },
  { key: 'review', icon: '🧭', name: 'Theo dõi & rà soát' },
];
let allTasks = [];
let repeatStats = null; // P54: số lần đã làm việc lặp trong 30 ngày // bản sao để hàng việc biết việc lớn / các bước
const idEq = (a, b) => a != null && b != null && String(a) === String(b);
const FILTERS = [
  { key: 'week', icon: '🗓', name: 'Tuần này' },
  { key: 'important', icon: '🚩', name: 'Quan trọng' },
  { key: 'nodate', icon: '⏳', name: 'Chưa lên lịch' },
  { key: 'repeat', icon: '🔁', name: 'Việc lặp lại' },
  { key: 'all', icon: '🗂', name: 'Tất cả việc' },
];

async function loadPrefs() { prefs ??= { list: 'today', group: 'date', ...((await getSetting('listPrefs')) ?? {}) }; return prefs; }
// Mở thẳng một danh sách (vd từ thẻ ở màn Hôm nay).
export async function setTaskList(list) { await loadPrefs(); prefs.list = list; selectedId = null; detailOpen = false; await setSetting('listPrefs', prefs); }
function setPref(patch) { Object.assign(prefs, patch); setSetting('listPrefs', prefs); notifyChange(); }

const effDay = (t, today) => t.dueDate ?? (t.status === 'today' ? today : null);

function inList(key, t, today) {
  if (key === 'done') return t.status === 'done';
  if (t.status === 'done') return false;
  const d = effDay(t, today);
  const ws = weekStart(today);
  switch (key) {
    case 'today': return (!!d && d <= today) || dueFollowUp(t, today);
    case 'waiting': return !!t.waiting;
    case 'repeat': return !!t.repeat;
    case 'review': return false;
    case 'next7': return !!d && d <= addDays(today, 6);
    case 'inbox': return t.status === 'inbox';
    case 'week': return !!d && d >= ws && d <= addDays(ws, 6);
    case 'important': return prioOf(t) >= 2;
    case 'nodate': return !d;
    case 'all': return true;
    default: return key.startsWith('p:') && t.projectId === key.slice(2);
  }
}
// Việc đã xong hiện cuối danh sách (nhóm "Đã xong", thu gọn).
function doneInList(key, t, today) {
  if (t.status !== 'done') return false;
  if (key === 'today' || key === 'next7') return (t.doneAt ?? '').slice(0, 10) === today || (t.dueDate === today);
  if (key.startsWith('p:')) return t.projectId === key.slice(2);
  return false;
}

const byTime = (a, b) => `${a.dueDate ?? '9'} ${a.dueTime ?? '99'}`.localeCompare(`${b.dueDate ?? '9'} ${b.dueTime ?? '99'}`) || prioOf(b) - prioOf(a) || a.createdAt.localeCompare(b.createdAt);

function groupTasks(tasks, today, projects) {
  const g = prefs.group;
  if (g === 'priority') {
    return [3, 2, 1, 0].map((lv) => ({ key: `pr${lv}`, name: PRIORITIES[lv].name, color: PRIORITIES[lv].color, items: tasks.filter((t) => prioOf(t) === lv).sort(byTime) }));
  }
  if (g === 'project') {
    return [...projects.map((p) => ({ key: `pj${p.id}`, name: `${p.icon} ${p.name}`, items: tasks.filter((t) => t.projectId === p.id).sort(byTime) })),
      { key: 'pjnone', name: '📥 Không có project', items: tasks.filter((t) => !projects.some((p) => p.id === t.projectId)).sort(byTime) }];
  }
  if (g === 'none') return [{ key: 'all', name: null, items: [...tasks].sort(byTime) }];
  const tm = addDays(today, 1), d7 = addDays(today, 6);
  const buckets = [
    ['overdue', 'Quá hạn', (d) => d && d < today],
    ['today', 'Hôm nay', (d) => d === today],
    ['tomorrow', 'Ngày mai', (d) => d === tm],
    ['next7', '7 ngày tới', (d) => d && d > tm && d <= d7],
    ['later', 'Sau này', (d) => d && d > d7],
    ['nodate', 'Chưa có ngày', (d) => !d],
  ];
  const nudge = tasks.filter((t) => dueFollowUp(t, today));
  const rest = tasks.filter((t) => !nudge.includes(t));
  return [{ key: 'nudge', name: '📨 Cần nhắc người khác', items: nudge },
    ...buckets.map(([key, name, test]) => ({ key, name, items: rest.filter((t) => test(effDay(t, today))).sort(byTime) }))];
}

// ---------- hàng việc ----------
function checkBox(t) {
  const done = t.status === 'done';
  return h('button', {
    class: `tcheck p${prioOf(t)}${done ? ' on' : ''}`, role: 'checkbox', 'aria-checked': String(done),
    'aria-label': `${done ? 'Bỏ hoàn thành' : 'Hoàn thành'}: ${t.title}`,
    onclick: (e) => {
      e.stopPropagation();
      const today = todayKey();
      triage(t.id, done ? ((t.dueDate ?? today) <= today ? 'today' : 'week') : 'done').then(() => { if (!done && t.parentId) afterStepDone(t.id); });
    },
  }, done ? '✓' : '');
}

function row(t, projects, today, showProject) {
  const proj = projects.find((p) => p.id === t.projectId);
  const subs = t.subtasks ?? [];
  const overdue = t.dueDate && t.dueDate < today && t.status !== 'done';
  const steps = stepsOf(allTasks, t.id);
  const parent = t.parentId != null ? allTasks.find((x) => idEq(x.id, t.parentId)) : null;
  const w = t.waiting && t.status !== 'done' ? t.waiting : null;
  return h('li', {
    class: `trow${t.id === selectedId ? ' sel' : ''}${t.status === 'done' ? ' is-done' : ''}`, draggable: 'true', dataset: { id: t.id },
    tabindex: '0', onclick: () => select(t.id), onkeydown: (e) => { if (e.key === 'Enter') select(t.id); },
  },
    checkBox(t),
    h('span', { class: 'trow-title' }, t.title,
      parent ? h('small', { class: 'trow-parent', title: 'Bước của việc lớn' }, `↳ ${parent.title}`) : null),
    h('span', { class: 'trow-meta' },
      w ? h('span', { class: `twait${w.followUp <= today ? ' due' : ''}`, title: `Đang chờ ${w.who}` }, w.followUp <= today ? `📨 Nhắc ${w.who}` : `⏳ ${w.who}`) : null,
      steps.length ? h('span', { class: 'tic tsteps', title: 'Các bước' }, `🪜 ${steps.filter((x) => x.status === 'done').length}/${steps.length}`) : null,
      t.note ? h('span', { class: 'tic', title: 'Có ghi chú' }, '≡') : null,
      subs.length ? h('span', { class: 'tic', title: 'Việc con' }, `☑ ${subs.filter((s) => s.done).length}/${subs.length}`) : null,
      t.repeat ? h('span', { class: 'tic', title: 'Lặp lại' }, repeatStats ? `✓ ${repeatStats.get(`${t.repeat}|${t.title}`) ?? 0} lần/30 ngày` : '🔁') : null,
      t.dueTime && t.remind !== -1 ? h('span', { class: 'tic', title: 'Có nhắc' }, '⏰') : null,
      showProject && proj ? h('span', { class: 'tproj', style: `--pc:${proj.color}` }, proj.name) : null,
      t.dueDate ? h('span', { class: `tdue${overdue ? ' overdue' : ''}` }, dueLabel(t, today)) : null));
}

function select(id) {
  selectedId = id; detailOpen = true;
  notifyChange();
}

// ---------- chi tiết ----------
async function detail(projects, today) {
  const t = selectedId ? await getTask(selectedId) : null;
  if (!t) {
    return h('aside', { class: 'tdetail empty' },
      h('div', { class: 'tdetail-empty' }, h('div', { class: 'empty-ic' }, '📝'), h('p', {}, 'Bấm vào một việc để xem chi tiết'), h('p', { class: 'muted small' }, 'Đặt ngày, giờ nhắc, lặp lại, ưu tiên và việc con ở đây.')));
  }
  const subs = t.subtasks ?? [];
  const saveSubs = (list) => updateTask(t.id, { subtasks: list });
  const lv = prioOf(t);
  const overdue = t.dueDate && t.dueDate < today && t.status !== 'done';
  return h('aside', { class: 'tdetail', 'aria-label': 'Chi tiết việc' },
    h('div', { class: 'tdetail-top' },
      h('button', { class: 'icon-btn back', 'aria-label': 'Quay lại danh sách', onclick: () => { detailOpen = false; notifyChange(); } }, '‹'),
      checkBox(t),
      h('button', {
        class: `tdate${t.dueDate ? '' : ' empty'}${overdue ? ' overdue' : ''}`,
        onclick: async () => {
          const v = await pickDate(t);
          if (!v) return;
          await updateTask(t.id, v);
          if (v.dueDate === today && t.status === 'inbox') await triage(t.id, 'today');
        },
      }, '📅 ', t.dueDate ? dueLabel({ ...t, dueTime: null }, today) + (t.dueTime ? `, ${t.dueTime}` : '') : 'Ngày & nhắc nhở',
        t.repeat ? h('span', { class: 'tic' }, ` 🔁 ${REPEATS.find((r) => r[0] === t.repeat)?.[1] ?? ''}`) : null),
      h('label', { class: 'tflag', title: 'Ưu tiên' },
        h('span', { class: `flag p${lv}`, 'aria-hidden': 'true' }, '⚑'),
        h('select', {
          'aria-label': 'Mức ưu tiên',
          onchange: (e) => { const p = PRIORITIES[+e.target.value]; updateTask(t.id, { important: p.important, urgent: p.urgent }); },
        }, [...PRIORITIES].reverse().map((p) => h('option', { value: p.level, selected: p.level === lv }, `⚑ ${p.name}`))))),
    parentOf(t) ? h('button', { class: 'tparent', onclick: () => select(parentOf(t).id) }, `↳ Bước của việc lớn: ${parentOf(t).title}`) : null,
    h('input', {
      class: 'tdetail-title', value: t.title, maxlength: '200', 'aria-label': 'Tên việc',
      onchange: (e) => { const v = e.target.value.trim(); if (v) updateTask(t.id, { title: v }); },
      onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); },
    }),
    waitBlock(t, today),
    stepsBlock(t, today),
    subs.length ? h('h4', { class: 'tsec-h' }, '☑ Checklist nhanh') : null,
    h('ul', { class: 'subtasks' },
      subs.map((s, i) => h('li', { class: `sub${s.done ? ' is-done' : ''}` },
        h('button', {
          class: `tcheck small${s.done ? ' on' : ''}`, role: 'checkbox', 'aria-checked': String(!!s.done), 'aria-label': `Việc con: ${s.text}`,
          onclick: () => saveSubs(subs.map((x, j) => (j === i ? { ...x, done: !x.done } : x))),
        }, s.done ? '✓' : ''),
        h('input', {
          class: 'sub-text', value: s.text, 'aria-label': 'Nội dung việc con',
          onchange: (e) => { const v = e.target.value.trim(); saveSubs(v ? subs.map((x, j) => (j === i ? { ...x, text: v } : x)) : subs.filter((_, j) => j !== i)); },
          onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); },
        }),
        h('button', { class: 'icon-btn', title: 'Biến thành bước có ngày riêng', 'aria-label': `Biến “${s.text}” thành bước có ngày riêng`, onclick: async () => { if (await promoteSub(t.id, i)) toast('🪜 Đã thành bước — bấm 📅 cạnh bước để đặt ngày'); } }, '🪜'),
        h('button', { class: 'icon-btn', 'aria-label': 'Xóa việc con', onclick: () => saveSubs(subs.filter((_, j) => j !== i)) }, '✕'))),
      h('li', { class: 'sub add' },
        h('span', { class: 'sub-plus' }, '＋'),
        h('input', {
          class: 'sub-text', placeholder: 'Thêm mục checklist (việc vụn, không cần ngày)', 'aria-label': 'Thêm mục checklist',
          onkeydown: (e) => {
            if (e.key !== 'Enter') return;
            const v = e.target.value.trim();
            if (!v) return;
            e.target.value = '';
            saveSubs([...subs, { id: Date.now().toString(36), text: v, done: false }]);
          },
        }))),
    h('textarea', {
      class: 'tdetail-note', rows: '6', placeholder: 'Mô tả, ghi chú…', 'aria-label': 'Ghi chú',
      onchange: (e) => updateTask(t.id, { note: e.target.value.trim() || null }),
    }, t.note ?? ''),
    h('div', { class: 'tdetail-foot' },
      h('select', {
        class: 'input', 'aria-label': 'Project',
        onchange: async (e) => {
          let v = e.target.value || null;
          if (v === '__new') { const name = prompt('Tên project mới'); v = name ? (await addProject(name))?.id ?? null : t.projectId ?? null; }
          updateTask(t.id, { projectId: v });
        },
      }, h('option', { value: '' }, '📥 Không có project'),
        projects.map((p) => h('option', { value: p.id, selected: p.id === t.projectId }, `${p.icon} ${p.name}`)),
        h('option', { value: '__new' }, '＋ Project mới…')),
      h('span', { class: 'grow' }),
      t.status !== 'done' ? h('button', { class: 'icon-btn', title: 'Tập trung vào việc này', 'aria-label': 'Tập trung vào việc này', onclick: () => startFocusOn(t.id) }, '▶') : null,
      h('button', { class: 'icon-btn', title: 'Xóa việc', 'aria-label': 'Xóa việc', onclick: () => { selectedId = null; detailOpen = false; remove(t.id); } }, '🗑')));
}

const parentOf = (t) => (t.parentId != null ? allTasks.find((x) => idEq(x.id, t.parentId)) ?? null : null);
const dshort = (day) => { const [, m, d] = day.split('-'); return `${+d}/${+m}`; };
let refocus = 0; // sau khi thêm bước, giữ con trỏ ở ô thêm bước để gõ tiếp

// P53: các bước của việc lớn — mỗi bước là việc thật, có hạn riêng.
function stepsBlock(t, today) {
  const steps = stepsOf(allTasks, t.id);
  const done = steps.filter((s) => !isOpen(s)).length;
  const undated = steps.filter((s) => isOpen(s) && !s.dueDate).length;
  return h('section', { class: 'tsteps-box' },
    h('div', { class: 'tsteps-head' },
      h('h4', { class: 'tsec-h' }, '🪜 Các bước', steps.length ? h('span', { class: 'count' }, ` ${done}/${steps.length}`) : null),
      undated && isOpen(t) ? h('button', {
        class: 'link-btn small', onclick: async () => {
          const prev = await spreadSteps(t.id);
          if (prev.length) toast(`🗓 Đã xếp ${prev.length} bước, mỗi ngày làm việc một bước`, { onAction: async () => { for (const [id, p] of prev) await updateTask(id, p); } });
        },
      }, `🗓 Xếp lịch ${undated} bước chưa có ngày`) : null),
    steps.length ? h('div', { class: 'progress thin' }, h('span', { style: `width:${Math.round((done / steps.length) * 100)}%` })) : null,
    h('ul', { class: 'subtasks' },
      steps.map((s) => {
        const od = s.dueDate && s.dueDate < today && isOpen(s);
        return h('li', { class: `sub step${isOpen(s) ? '' : ' is-done'}` },
          checkBox(s),
          h('button', { class: 'step-title', title: 'Mở bước này', onclick: () => select(s.id) }, s.title,
            s.waiting && isOpen(s) ? h('small', { class: 'twait' }, ` ⏳ ${s.waiting.who}`) : null),
          h('button', {
            class: `step-due${s.dueDate ? '' : ' nodate'}${od ? ' overdue' : ''}`, title: 'Đặt ngày cho bước', 'aria-label': `Ngày của bước ${s.title}`,
            onclick: async () => { const v = await pickDate(s); if (v) await updateTask(s.id, { ...v, status: statusForDay(s, v.dueDate, today) }); },
          }, s.dueDate ? dueLabel(s, today) : '📅'));
      }),
      isOpen(t) ? h('li', { class: 'sub add' },
        h('span', { class: 'sub-plus' }, '＋'),
        h('input', {
          class: 'sub-text step-add', 'aria-label': 'Thêm bước',
          placeholder: steps.length ? 'Thêm bước tiếp, ví dụ “gửi bản nháp thứ 5”' : 'Chia nhỏ: gõ bước đầu, ví dụ “lên dàn ý mai”',
          onkeydown: async (e) => {
            if (e.key !== 'Enter') return;
            const v = e.target.value.trim();
            if (!v) return;
            e.target.value = '';
            refocus = Date.now();
            const st = await addStep(t.id, v);
            if (st) toast(`🪜 Đã thêm bước${st.dueDate ? ` · ${dueLabel(st, today)}` : ' (chưa có ngày)'}`);
          },
        })) : null),
    !steps.length && isOpen(t) ? h('p', { class: 'muted small' }, 'Việc lớn làm nhiều ngày? Chia thành các bước, mỗi bước có ngày riêng → tự hiện ở “Hôm nay”, Bảng và Lịch đúng ngày, không sợ sót.') : null);
}

// P53: đang chờ người khác phản hồi.
function waitBlock(t, today) {
  if (!isOpen(t)) return null;
  const w = t.waiting;
  if (!w) return h('button', { class: 'chip twait-start', onclick: () => askWaiting(t) }, '⏳ Đang chờ người khác phản hồi?');
  const due = w.followUp <= today;
  return h('section', { class: `twait-box${due ? ' due' : ''}` },
    h('p', {}, due ? '📨 ' : '⏳ ', 'Đang chờ ', h('b', {}, w.who), ` từ ${dshort(w.since)}`, w.nudges ? ` · đã nhắc ${w.nudges} lần` : ''),
    h('p', { class: 'small muted' }, due ? `Đến lúc hỏi lại ${w.who} rồi (hẹn ${dateLabel(w.followUp, today).text.toLowerCase()}).` : `Mình sẽ nhắc bạn hỏi lại vào ${dateLabel(w.followUp, today).text.toLowerCase()} (${dshort(w.followUp)}).`),
    h('div', { class: 'presets' },
      h('button', { class: `chip${due ? ' on' : ''}`, onclick: async () => { const n = await nudged(t.id); if (n) toast(`📨 Đã ghi lần nhắc thứ ${n.nudges}. Hẹn hỏi lại ${dshort(n.followUp)}`); } }, '📨 Mình vừa nhắc xong'),
      h('button', { class: 'chip', onclick: async () => { const r = await gotReply(t.id); if (r) toast(`✅ ${r.who} đã phản hồi — làm tiếp thôi!`); } }, '✅ Đã có phản hồi'),
      h('button', { class: 'chip', onclick: async () => { const v = await pickDate({ dueDate: w.followUp }); if (v?.dueDate) await setFollowUp(t.id, v.dueDate); } }, '🗓 Đổi ngày nhắc'),
      h('button', { class: 'chip', onclick: () => askWaiting(t) }, '✎')));
}
function askWaiting(t) {
  const gaps = [[1, 'Mai'], [2, '2 ngày'], [3, '3 ngày'], [7, '1 tuần']];
  let gap = t.waiting?.gap ?? 2;
  const body = h('div', {});
  const dlg = h('dialog', { class: 'sheet', 'aria-label': 'Đang chờ ai' }, body);
  const who = h('input', { class: 'input', value: t.waiting?.who ?? '', maxlength: '40', placeholder: 'Ví dụ: anh Nam, team kế toán, khách ABC', 'aria-label': 'Đang chờ ai' });
  const draw = () => mount(body,
    h('h3', {}, '⏳ Đang chờ ai phản hồi?'),
    h('label', { class: 'field' }, h('span', {}, 'Người / bên đang chờ'), who),
    h('p', { class: 'small' }, 'Chưa thấy trả lời thì nhắc mình hỏi lại sau:'),
    h('div', { class: 'presets', role: 'radiogroup' }, gaps.map(([n, l]) => h('button', { type: 'button', class: `chip${gap === n ? ' on' : ''}`, role: 'radio', 'aria-checked': String(gap === n), onclick: () => { gap = n; draw(); } }, l))),
    h('div', { class: 'sheet-actions' },
      t.waiting ? h('button', { type: 'button', class: 'chip danger', onclick: async () => { dlg.close(); await updateTask(t.id, { waiting: null }); } }, 'Bỏ chờ') : null,
      h('span', { class: 'grow' }),
      h('button', { type: 'button', class: 'chip', onclick: () => dlg.close() }, 'Hủy'),
      h('button', { type: 'button', class: 'btn', onclick: async () => { dlg.close(); const w = await setWaiting(t.id, who.value, gap); if (w) toast(`⏳ Đang chờ ${w.who} · nhắc bạn hỏi lại ${dshort(w.followUp)}`); } }, 'Lưu')));
  draw();
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
  who.focus();
}

// P53: màn 🧭 Theo dõi & rà soát — mỗi sáng/cuối tuần lướt 2 phút là không sót việc.
function reviewPane(all, projects, today) {
  const r = review(all, today);
  const stop = (fn) => (e) => { e.stopPropagation(); fn(); };
  const line = (t, extra, actions) => h('li', { class: 'rv-item', tabindex: '0', onclick: () => select(t.id), onkeydown: (e) => { if (e.key === 'Enter') select(t.id); } },
    h('div', { class: 'grow' }, h('div', { class: 'rv-title' }, t.title), extra ? h('div', { class: 'rv-sub' }, extra) : null),
    actions ? h('div', { class: 'rv-acts' }, actions) : null);
  const sec = (title, n, items, more) => (n ? h('section', { class: 'rv-sec' }, h('h3', {}, title, h('span', { class: 'count' }, n)), h('ul', { class: 'rv-list' }, items), more ?? null) : null);
  const proj = projects.map((p) => {
    const ts = all.filter((t) => t.projectId === p.id);
    const open = ts.filter(isOpen);
    return { p, total: ts.length, open: open.length, done: ts.length - open.length, overdue: open.filter((t) => t.dueDate && t.dueDate < today).length, waiting: open.filter((t) => t.waiting).length };
  }).filter((x) => x.open);
  const later = r.waiting.filter((t) => t.waiting.followUp > today);
  return h('div', { class: 'review' },
    h('p', { class: 'insight' }, r.attention
      ? `🧭 Có ${r.attention} chỗ cần bạn xử lý. Mỗi sáng lướt màn này 2 phút: nhắc ai cần nhắc, mỗi việc lớn có bước kế tiếp có ngày, dọn việc quá hạn.`
      : '🎉 Mọi thứ đang trong tầm kiểm soát: không ai cần nhắc, việc lớn nào cũng có bước kế tiếp.'),
    sec('📨 Cần nhắc người khác', r.nudge.length, r.nudge.map((t) => line(t,
      `Chờ ${t.waiting.who} từ ${dshort(t.waiting.since)}${t.waiting.nudges ? ` · đã nhắc ${t.waiting.nudges} lần` : ''}`,
      [h('button', { class: 'chip', onclick: stop(async () => { const n = await nudged(t.id); if (n) toast(`📨 Hẹn hỏi lại ${dshort(n.followUp)}`); }) }, '📨 Đã nhắc'),
        h('button', { class: 'chip', onclick: stop(async () => { const w = await gotReply(t.id); if (w) toast(`✅ ${w.who} đã phản hồi`); }) }, '✅ Có phản hồi')]))),
    sec('🪜 Việc lớn đang làm', r.big.length, r.big.map((b) => line(b.t,
      [h('div', { class: 'progress thin' }, h('span', { style: `width:${Math.round((b.done / b.total) * 100)}%` })),
        h('span', {}, `${b.done}/${b.total} bước · `),
        b.allDone ? h('b', {}, '✅ Xong hết các bước') : b.noDate ? h('b', { class: 'warn' }, '⚠️ Các bước còn lại chưa có ngày') : h('span', {}, `Bước kế: ${b.next.title}${b.next.dueDate ? ` (${dueLabel(b.next, today)})` : ''}`)],
      b.allDone ? h('button', { class: 'chip', onclick: stop(() => triage(b.t.id, 'done')) }, '✓ Xong việc lớn')
        : b.noDate ? h('button', { class: 'chip', onclick: stop(async () => { const prev = await spreadSteps(b.t.id); if (prev.length) toast(`🗓 Đã xếp ${prev.length} bước vào các ngày tới`); }) }, '🗓 Xếp lịch') : null))),
    sec('🔥 Quá hạn', r.overdue.length, r.overdue.slice(0, 8).map((t) => line(t, `Hạn ${dueLabel(t, today)}`)),
      h('button', { class: 'chip', onclick: () => rescheduleMany(r.overdue.map((t) => t.id), today) }, `↪ Dời hết ${r.overdue.length} việc sang hôm nay`)),
    sec('⏳ Đang chờ, chưa tới ngày nhắc', later.length, later.map((t) => line(t, `Chờ ${t.waiting.who} · hẹn hỏi lại ${dshort(t.waiting.followUp)}`))),
    sec('🐢 Lâu rồi chưa đụng tới', r.stale.length, r.stale.slice(0, 6).map((t) => line(t, 'Hơn 2 tuần không có ngày, không thay đổi — đặt ngày, chia bước hoặc xóa cho nhẹ đầu',
      h('button', { class: 'chip', onclick: stop(() => rescheduleMany([t.id], addDays(today, 1))) }, 'Mai làm')))),
    proj.length ? h('section', { class: 'rv-sec' }, h('h3', {}, '📁 Dự án / danh sách'),
      h('div', { class: 'rv-projects' }, proj.map((x) => h('button', { class: 'rv-proj', style: `--pc:${x.p.color}`, onclick: () => setPref({ list: `p:${x.p.id}` }) },
        h('b', {}, `${x.p.icon} ${x.p.name}`),
        h('div', { class: 'progress thin' }, h('span', { style: `width:${Math.round((x.done / x.total) * 100)}%` })),
        h('small', {}, `${x.open} việc còn lại`, x.overdue ? ` · 🔥 ${x.overdue} quá hạn` : '', x.waiting ? ` · ⏳ ${x.waiting} đang chờ` : ''))))) : null);
}

// ---------- thanh trái ----------
function sidebar(all, projects, today) {
  const att = review(all, today).attention;
  const count = (key) => (key === 'review' ? att : all.filter((t) => inList(key, t, today)).length);
  const item = ({ key, icon, name, color }, drop) => h('button', {
    class: `tnav-item${prefs.list === key ? ' on' : ''}`, dataset: drop ? { drop } : {}, style: color ? `--pc:${color}` : null,
    onclick: () => { navOpen = false; selectedId = null; detailOpen = false; setPref({ list: key }); },
  }, h('span', { class: 'tnav-ic' }, icon), h('span', { class: 'grow' }, name), key === 'done' ? null : h('span', { class: `count${key === 'review' && count(key) ? ' hot' : ''}` }, count(key) || ''));
  const projItem = (p) => h('div', { class: 'tnav-row' },
    item({ key: `p:${p.id}`, icon: p.icon, name: p.name, color: p.color }, `p:${p.id}`),
    h('button', { class: 'tnav-edit', title: 'Sửa danh sách', 'aria-label': `Sửa danh sách ${p.name}`, onclick: () => editProject(p) }, '✎'));
  return h('nav', { class: `tnav${navOpen ? ' open' : ''}`, 'aria-label': 'Danh sách việc' },
    SMART.map((s) => item(s, s.key === 'today' ? `d:${today}` : s.key === 'inbox' ? 'inbox' : null)),
    h('div', { class: 'tnav-sep' }),
    h('h4', {}, 'Danh sách'),
    projects.map(projItem),
    h('form', {
      class: 'tnav-add', onsubmit: async (e) => {
        e.preventDefault();
        const v = e.target.elements.n.value.trim();
        if (!v) return;
        const p = await addProject(v);
        if (p) setPref({ list: `p:${p.id}` });
      },
    }, h('input', { class: 'input', name: 'n', placeholder: '＋ Thêm danh sách', maxlength: '40', 'aria-label': 'Tên danh sách mới' })),
    h('h4', {}, 'Bộ lọc'),
    FILTERS.map((f) => item(f)),
    h('div', { class: 'tnav-sep' }),
    item({ key: 'done', icon: '✅', name: 'Đã hoàn thành' }, 'done'));
}

// P16.03: sửa tên, biểu tượng (chọn sẵn hoặc gõ emoji bất kỳ), màu, xóa danh sách.
function editProject(p) {
  const v = { name: p.name, icon: p.icon, color: p.color };
  const body = h('div', { class: 'pe' });
  const dlg = h('dialog', { class: 'sheet', 'aria-label': 'Sửa danh sách' }, body);
  const draw = () => mount(body,
    h('div', { class: 'pe-head' },
      h('span', { class: 'pe-preview', style: `--pc:${v.color}` }, v.icon),
      h('input', { class: 'input grow', value: v.name, maxlength: '40', 'aria-label': 'Tên danh sách', oninput: (e) => { v.name = e.target.value; } })),
    h('h4', {}, 'Biểu tượng'),
    h('div', { class: 'pe-icons', role: 'radiogroup', 'aria-label': 'Biểu tượng' }, PROJECT_ICONS.map((ic) => h('button', {
      type: 'button', class: `pe-ic${ic === v.icon ? ' on' : ''}`, role: 'radio', 'aria-checked': String(ic === v.icon), onclick: () => { v.icon = ic; draw(); },
    }, ic))),
    h('label', { class: 'field-inline small' }, 'Hoặc gõ emoji khác:',
      h('input', {
        class: 'input num', maxlength: '4', placeholder: '🦄', 'aria-label': 'Emoji tùy chọn',
        onchange: (e) => { const x = [...new Intl.Segmenter().segment(e.target.value.trim())][0]?.segment; if (x) { v.icon = x; draw(); } },
      })),
    h('h4', {}, 'Màu'),
    h('div', { class: 'swatches', role: 'radiogroup', 'aria-label': 'Màu' }, [...PROJECT_COLORS, ...PROJECT_COLORS_MORE].map((c) => h('button', {
      type: 'button', class: `swatch${c === v.color ? ' on' : ''}`, style: `--pc:${c}`, role: 'radio', 'aria-checked': String(c === v.color), 'aria-label': `Màu ${c}`,
      onclick: () => { v.color = c; draw(); },
    })),
      h('label', { class: 'swatch custom', title: 'Màu tự chọn', style: `--pc:${v.color}` }, h('input', { type: 'color', value: v.color, 'aria-label': 'Màu tự chọn', oninput: (e) => { v.color = e.target.value; draw(); } }))),
    h('div', { class: 'sheet-actions' },
      h('button', {
        type: 'button', class: 'chip danger', onclick: async () => {
          if (!confirm(`Xóa danh sách “${p.name}”? Các việc vẫn giữ, chỉ bỏ gắn danh sách.`)) return;
          dlg.close(); if (prefs.list === `p:${p.id}`) prefs.list = 'today'; await deleteProject(p.id);
        },
      }, '🗑 Xóa'),
      h('span', { class: 'grow' }),
      h('button', { type: 'button', class: 'chip', onclick: () => dlg.close() }, 'Hủy'),
      h('button', {
        type: 'button', class: 'btn', onclick: async () => {
          await updateProject(p.id, { name: v.name.trim() || p.name, icon: v.icon, color: v.color });
          dlg.close(); toast('Đã lưu danh sách');
        },
      }, 'Lưu')));
  draw();
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

function listTitle(key, projects) {
  const all = [...SMART, ...FILTERS, { key: 'done', icon: '✅', name: 'Đã hoàn thành' }];
  const s = all.find((x) => x.key === key);
  if (s) return s.name;
  const p = projects.find((x) => `p:${x.id}` === key);
  return p ? `${p.icon} ${p.name}` : 'Việc';
}

function addOpts(key, today) {
  if (key === 'today' || key === 'next7' || key === 'week') return { status: 'today', dueDate: today };
  if (key === 'inbox' || key === 'all') return { status: 'inbox' };
  if (key === 'nodate') return { status: 'later' };
  if (key === 'waiting') return { status: 'week' };
  if (key === 'repeat') return { status: 'today' };
  if (key === 'important') return { status: 'week', important: true };
  if (key.startsWith('p:')) return { status: 'week', projectId: key.slice(2) };
  return { status: 'inbox' };
}

export async function renderTasks(root) {
  await loadPrefs();
  const today = todayKey();
  const projects = await getProjects();
  if (prefs.list.startsWith('p:') && !projects.some((p) => `p:${p.id}` === prefs.list)) prefs.list = 'today';
  const all = await getAll('tasks');
  allTasks = all;
  const key = prefs.list;
  repeatStats = null;
  const tasks = all.filter((t) => inList(key, t, today));
  const showProject = !key.startsWith('p:');

  let groups;
  if (key === 'done') {
    const days = new Map();
    for (const t of tasks.sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? '')).slice(0, 150)) {
      const d = (t.doneAt ?? '').slice(0, 10);
      if (!days.has(d)) days.set(d, []);
      days.get(d).push(t);
    }
    groups = [...days].map(([d, items]) => ({ key: `d${d}`, name: d === today ? 'Hôm nay' : d === addDays(today, -1) ? 'Hôm qua' : d.split('-').reverse().join('/'), items }));
  } else if (key === 'waiting') {
    groups = [{ key: 'wdue', name: '📨 Đến lúc nhắc', items: tasks.filter((t) => dueFollowUp(t, today)) },
      { key: 'wlater', name: '⏳ Đang chờ', items: tasks.filter((t) => isOpen(t) && !dueFollowUp(t, today)).sort((a, b) => a.waiting.followUp.localeCompare(b.waiting.followUp)) }];
  } else if (key === 'repeat') {
    // P54: nhóm theo tần suất; đếm số lần đã làm trong 30 ngày (cùng tên + cùng kiểu lặp).
    const since = addDays(today, -29);
    repeatStats = new Map();
    for (const t of all) {
      if (t.status !== 'done' || !t.repeat || (t.doneAt ?? '').slice(0, 10) < since) continue;
      const k = `${t.repeat}|${t.title}`;
      repeatStats.set(k, (repeatStats.get(k) ?? 0) + 1);
    }
    groups = REPEATS.filter(([v]) => v).map(([v, name]) => ({ key: `r${v}`, name: `🔁 ${name}`, items: tasks.filter((t) => t.repeat === v).sort(byTime) }));
  } else if (key === 'review') {
    groups = [];
  } else {
    groups = groupTasks(tasks, today, projects);
    const done = all.filter((t) => doneInList(key, t, today));
    if (done.length) groups.push({ key: 'done', name: 'Đã xong', items: done });
  }
  groups = groups.filter((g) => g.items.length);
  if (selectedId && !all.some((t) => t.id === selectedId)) { selectedId = null; detailOpen = false; }
  const opts = addOpts(key, today);
  const title = listTitle(key, projects);

  mount(root,
    h('div', { class: `tt${detailOpen ? ' detail-open' : ''}` },
      sidebar(all, projects, today),
      h('section', { class: 'tlist' },
        h('div', { class: 'tlist-head' },
          h('button', { class: 'icon-btn menu', 'aria-label': 'Mở danh sách', onclick: () => { navOpen = !navOpen; notifyChange(); } }, '☰'),
          h('h2', {}, title),
          h('span', { class: 'grow' }),
          ['done', 'review', 'waiting', 'repeat'].includes(key) ? null : h('label', { class: 'tgroup', title: 'Nhóm theo' }, '⇅',
            h('select', { 'aria-label': 'Nhóm theo', onchange: (e) => setPref({ group: e.target.value }) },
              [['date', 'Nhóm theo ngày'], ['priority', 'Nhóm theo ưu tiên'], ['project', 'Nhóm theo danh sách'], ['none', 'Không nhóm']].map(([v, l]) => h('option', { value: v, selected: prefs.group === v }, l))))),
        taskSubnav('tasks'),
        key === 'review' ? reviewPane(all, projects, today) : null,
        key === 'done' || key === 'review' ? null : h('form', {
          class: 'tadd', onsubmit: async (e) => {
            e.preventDefault();
            const input = e.target.elements.t;
            let text = input.value.trim();
            if (!text) return;
            input.value = '';
            // "@Lan" trong câu = đang chờ Lan phản hồi
            const at = text.match(/(?:^|\s)@([\p{L}\p{N}_.-]+)/u);
            if (at) text = text.replace(at[0], ' ').trim() || text;
            const { dueDate, important, ...o } = opts;
            const t = await addTask(text, o);
            if (!t) return;
            if (at || key === 'waiting') await setWaiting(t.id, at ? at[1].replace(/_/g, ' ') : 'người khác');
            const patch = {};
            if (dueDate && !t.dueDate) patch.dueDate = dueDate;
            if (key === 'repeat' && !t.repeat) { patch.repeat = 'weekly'; patch.dueDate = t.dueDate ?? today; }
            if (important && !t.important) patch.important = true;
            if (Object.keys(patch).length) await updateTask(t.id, patch);
            toast(patch.repeat ? `Đã thêm “${t.title}” · lặp hằng tuần (đổi ở 📅 nếu cần)` : `Đã thêm “${t.title}”`);
          },
        }, h('input', { class: 'input', name: 't', maxlength: '200', placeholder: key === 'waiting' ? '＋ Việc đang chờ người khác, ví dụ “báo giá @Lan”' : key === 'repeat' ? '＋ Việc lặp lại, ví dụ “tổng hợp báo cáo mỗi thứ 6”, “đóng tiền nhà hằng tháng”, “họp 1:1 2 tuần 1 lần”' : `＋ Thêm việc vào “${title.replace(/^[^\p{L}\p{N}]+/u, '')}”, ví dụ “họp 15h mai” · “@Lan” = đang chờ Lan`, 'aria-label': 'Thêm việc' })),
        key === 'review' ? null : groups.length ? groups.map((g) => {
          const isCol = collapsed.has(g.key);
          return h('section', { class: 'tgroup-sec' },
            g.name ? h('button', {
              class: 'tgroup-head', 'aria-expanded': String(!isCol), style: g.color ? `--gc:${g.color}` : null,
              onclick: () => { if (isCol) collapsed.delete(g.key); else collapsed.add(g.key); notifyChange(); },
            }, h('span', { class: 'chev' }, isCol ? '›' : '⌄'), g.name, h('span', { class: 'count' }, g.items.length)) : null,
            isCol ? null : h('ul', { class: 'trows' }, g.items.map((t) => row(t, projects, today, showProject))));
        }) : h('div', { class: 'tempty' }, h('div', { class: 'empty-ic' }, key === 'done' ? '🌱' : '🎉'), h('p', {}, key === 'done' ? 'Chưa hoàn thành việc nào.' : key === 'repeat' ? 'Chưa có việc lặp lại. Gõ “mỗi ngày”, “mỗi thứ 2”, “2 tuần 1 lần”, “hằng tháng” khi thêm việc, hoặc đặt ở 📅 Ngày & nhắc nhở → Lặp lại.' : key === 'waiting' ? 'Không chờ ai cả. Khi giao việc hay hỏi ai đó, mở việc và bấm “⏳ Đang chờ người khác phản hồi?” — hoặc gõ “@tên” khi thêm việc.' : 'Không có việc nào ở đây. Thảnh thơi!'))),
      await detail(projects, today)),
  );
  if (refocus && Date.now() - refocus < 2500) root.querySelector('.step-add')?.focus();
}
