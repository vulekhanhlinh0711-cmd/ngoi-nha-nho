// P53: quản lý việc lớn kiểu dự án — chia việc lớn thành các BƯỚC (mỗi bước là một việc thật, có hạn riêng,
// hiện ở Hôm nay / Bảng / Lịch như mọi việc), và theo dõi việc ĐANG CHỜ người khác phản hồi (ai, nhắc lại khi nào).
// Dữ liệu chỉ thêm trường mới vào việc: parentId, waiting { who, since, followUp, gap, nudges, lastNudge }.
import { getAll } from '../../core/db.js';
import { logEvent } from '../../core/events.js';
import { todayKey } from '../../core/time.js';
import { addDays, toDate } from '../../core/dates.js';
import { addTask, getTask, updateTask, moveTask } from './tasks.js';
import { statusForDay } from './task-actions.js';
import { toast } from '../../ui/toast.js';

export const isOpen = (t) => t.status !== 'done';

// Các bước của một việc lớn, sắp theo hạn rồi thứ tự tạo.
export function stepsOf(all, id) {
  return all.filter((t) => t.parentId != null && String(t.parentId) === String(id))
    .sort((a, b) => (a.status === 'done') - (b.status === 'done') || `${a.dueDate ?? '9'}`.localeCompare(`${b.dueDate ?? '9'}`) || a.createdAt.localeCompare(b.createdAt));
}
// Bước kế tiếp cần làm (chưa xong, hạn sớm nhất).
export const nextStep = (steps) => steps.find(isOpen) ?? null;

// Thêm bước: câu gõ nhanh hiểu được ngày giờ ("gửi bản nháp thứ 5 9h").
export async function addStep(parentId, text) {
  const parent = await getTask(parentId);
  if (!parent || !text.trim()) return null;
  const t = await addTask(text, { status: 'later', projectId: parent.projectId ?? undefined });
  if (!t) return null;
  const patch = { parentId: parent.id, status: statusForDay({ status: 'later' }, t.dueDate, todayKey()) };
  if (!t.dueDate) patch.status = 'later';
  await updateTask(t.id, patch);
  return { ...t, ...patch };
}

// Biến một dòng checklist thành bước thật (để đặt ngày, hiện ở Hôm nay).
export async function promoteSub(parentId, index) {
  const parent = await getTask(parentId);
  const sub = parent?.subtasks?.[index];
  if (!sub) return null;
  const step = await addStep(parentId, sub.text);
  if (!step) return null;
  if (sub.done) await moveTask(step.id, 'done');
  await updateTask(parentId, { subtasks: parent.subtasks.filter((_, j) => j !== index) });
  return step;
}

// Các bước chưa có ngày → mỗi ngày làm việc (T2–T6) một bước, bắt đầu từ ngày mai.
export async function spreadSteps(parentId) {
  const all = await getAll('tasks');
  const todo = stepsOf(all, parentId).filter((s) => isOpen(s) && !s.dueDate);
  const today = todayKey();
  const dated = stepsOf(all, parentId).filter((s) => isOpen(s) && s.dueDate).map((s) => s.dueDate).sort();
  let day = dated.length && dated.at(-1) >= today ? dated.at(-1) : today;
  const prev = [];
  for (const s of todo) {
    do day = addDays(day, 1); while ([0, 6].includes(toDate(day).getDay()));
    prev.push([s.id, { dueDate: s.dueDate ?? null, status: s.status }]);
    await updateTask(s.id, { dueDate: day, status: statusForDay(s, day, today) });
  }
  return prev;
}

// ---- đang chờ người khác ----
const GAP = 2; // mặc định nhắc lại sau 2 ngày
export async function setWaiting(id, who, gap = GAP) {
  const today = todayKey();
  const t = await getTask(id);
  if (!t) return null;
  const w = { who: who.trim().slice(0, 40) || 'người khác', since: t.waiting?.since ?? today, followUp: addDays(today, gap), gap, nudges: t.waiting?.nudges ?? 0, lastNudge: t.waiting?.lastNudge ?? null };
  await updateTask(id, { waiting: w });
  await logEvent('task_waiting', { taskId: id, gap });
  return w;
}
// Vừa nhắc / hỏi lại xong → hẹn lần nhắc kế tiếp.
export async function nudged(id) {
  const t = await getTask(id);
  if (!t?.waiting) return null;
  const today = todayKey();
  const w = { ...t.waiting, nudges: (t.waiting.nudges ?? 0) + 1, lastNudge: today, followUp: addDays(today, t.waiting.gap ?? GAP) };
  await updateTask(id, { waiting: w });
  await logEvent('task_nudged', { taskId: id, n: w.nudges });
  return w;
}
export async function setFollowUp(id, day) {
  const t = await getTask(id);
  if (!t?.waiting || !day) return;
  await updateTask(id, { waiting: { ...t.waiting, followUp: day } });
}
// Đã có phản hồi → hết chờ; ghi vào ghi chú để sau này xem lại.
export async function gotReply(id) {
  const t = await getTask(id);
  if (!t?.waiting) return null;
  const w = t.waiting;
  const [, m, d] = todayKey().split('-');
  const line = `✅ ${+d}/${+m}: ${w.who} đã phản hồi${w.nudges ? ` (sau ${w.nudges} lần nhắc)` : ''}.`;
  await updateTask(id, { waiting: null, note: t.note ? `${t.note}\n${line}` : line });
  await logEvent('task_reply', { taskId: id, nudges: w.nudges ?? 0 });
  return w;
}
export const dueFollowUp = (t, today = todayKey()) => !!t.waiting && isOpen(t) && t.waiting.followUp <= today;

// Chạm hoàn thành một bước: nếu là bước cuối → gợi ý đánh dấu xong việc lớn.
export async function afterStepDone(stepId) {
  const s = await getTask(stepId);
  if (!s?.parentId || s.status !== 'done') return;
  const parent = await getTask(s.parentId);
  if (!parent || !isOpen(parent)) return;
  const left = stepsOf(await getAll('tasks'), parent.id).filter(isOpen).length;
  if (left) return;
  toast(`🎉 Xong hết các bước của “${parent.title.slice(0, 30)}”`, { actionLabel: 'Xong việc lớn', duration: 8000, onAction: () => moveTask(parent.id, 'done') });
}

// ---- tổng quan để rà soát (🧭 Theo dõi) ----
export function review(all, today = todayKey()) {
  const open = all.filter(isOpen);
  const parents = open.filter((t) => all.some((c) => c.parentId != null && String(c.parentId) === String(t.id)));
  const big = parents.map((p) => {
    const steps = stepsOf(all, p.id);
    const left = steps.filter(isOpen);
    const nx = nextStep(steps);
    return { t: p, steps, done: steps.length - left.length, total: steps.length, next: nx, noDate: left.length > 0 && !left.some((s) => s.dueDate), allDone: left.length === 0 };
  });
  const waiting = open.filter((t) => t.waiting).sort((a, b) => a.waiting.followUp.localeCompare(b.waiting.followUp));
  const overdue = open.filter((t) => t.dueDate && t.dueDate < today && !t.waiting);
  const staleDay = addDays(today, -14);
  const stale = open.filter((t) => !t.dueDate && !t.waiting && !t.parentId && !parents.includes(t) && (t.updatedAt ?? t.createdAt).slice(0, 10) <= staleDay)
    .sort((a, b) => (a.updatedAt ?? a.createdAt).localeCompare(b.updatedAt ?? b.createdAt));
  return {
    nudge: waiting.filter((t) => t.waiting.followUp <= today), waiting, big, overdue, stale,
    attention: waiting.filter((t) => t.waiting.followUp <= today).length + big.filter((b) => b.noDate || b.allDone).length + overdue.length,
  };
}
