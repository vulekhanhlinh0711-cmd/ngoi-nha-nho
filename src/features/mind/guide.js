// P59: Thiền có lời hướng dẫn tiếng Việt — "người thầy" đọc từng câu bằng giọng máy (Web Speech, chạy ngay trên máy,
// không gửi gì ra ngoài), xen khoảng lặng, chuông xoay, âm báo nhịp thở (lên giọng = hít vào, xuống giọng = thở ra)
// để nhắm mắt vẫn theo được. Bài viết dạng danh sách đoạn:
//   'câu nói'                → đọc (tự tách câu)
//   ['~', giây]              → khoảng lặng co giãn theo độ dài buổi chọn (dài thì tự chèn lời nhắc nhẹ)
//   ['.', giây]              → khoảng lặng cố định
//   ['bell']                 → chuông xoay
//   ['br', vòng, hít, giữ, thở, giữ2, sốVòngCóLời] → dẫn nhịp thở
import { h } from '../../ui/dom.js';

// ---------- Cài đặt giọng (theo từng máy, vì mỗi máy có giọng khác nhau) ----------
const DEF = { pack: 'gemini-sulafat', voice: '', rate: 0.9, amb: 'stream', ambVol: 0.35, cue: true, countAll: false };
export let guidePrefs = { ...DEF };
try { guidePrefs = { ...DEF, ...JSON.parse(localStorage.getItem('guideVoice') ?? '{}') }; } catch { /* mặc định */ }
export function saveGuidePrefs(p) { Object.assign(guidePrefs, p); if (p.pack) loadClips(p.pack); try { localStorage.setItem('guideVoice', JSON.stringify(guidePrefs)); } catch { /* bỏ qua */ } }

const TTS = typeof window !== 'undefined' && 'speechSynthesis' in window;
let voices = [];
const loadVoices = () => { voices = TTS ? speechSynthesis.getVoices() : []; };
if (TTS) { loadVoices(); speechSynthesis.addEventListener?.('voiceschanged', loadVoices); }
const isVi = (v) => /^vi/i.test(v.lang.replace('_', '-'));
const vScore = (v) => (/natural|online|neural|premium|enhanced/i.test(v.name) ? 5 : 0) + (/hoaimy|linh|google/i.test(v.name) ? 2 : 0) - (v.localService === false ? 0 : 0);
export function viVoices() { if (!voices.length) loadVoices(); return voices.filter(isVi).sort((a, b) => vScore(b) - vScore(a)); }
export const ttsSupported = () => TTS;
function pickVoice() { const vs = viVoices(); return vs.find((v) => v.name === guidePrefs.voice) ?? vs[0] ?? null; }

// Ước lượng thời gian đọc: tiếng Việt ~3,6 tiếng/giây ở tốc độ 0,9.
const syl = (t) => t.trim().split(/\s+/).filter(Boolean).length;
export const speechMs = (t) => {
  const id = clipId(t); const ms = typeof window !== 'undefined' && packs.size ? durs.get(packFor(id))?.[id] : null;
  return (ms ?? (syl(t) / 3.2) * 1000 + 350) * (0.9 / guidePrefs.rate);
};
export const sentences = (t) => t.match(/[^.!?;:]+[.!?;:]*/g)?.map((s) => s.trim()).filter((s) => s.length > 1) ?? [t];

// ---------- Giọng thu sẵn (file âm thanh đi kèm app, phát được trên mọi máy, kể cả máy để chế độ im lặng) ----------
// Mỗi câu một file assets/voice/<mã>.m4a; mã = FNV-1a của câu. Danh sách: assets/voice/index.json.
export function clipId(t) { let x = 0x811c9dc5; for (const ch of t) { x ^= ch.codePointAt(0); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(36); }
export const EXTRA_LINES = ['Hít vào', 'Giữ', 'Thở ra', 'Mình bắt đầu nhé.', 'Xin chào. Mình sẽ cùng bạn hít thở thật chậm, và thả lỏng cơ thể.'];
// Các bộ giọng thu sẵn. 'device' = giọng của máy (dự phòng).
export const VOICE_PACKS = [
  ['gemini-sulafat', '👩 Nữ · ấm áp (Sulafat)'],
  ['gemini-achernar', '👩 Nữ · mềm mại (Achernar)'],
  ['gemini-algieba', '👨 Nam · trầm ấm (Algieba)'],
  ['vieneu-quynhanh', '👩 Nữ · đọc truyện (Quỳnh Anh)'],
  ['vieneu-thientamduc', '👨 Nam · Thiền Tâm Đức'],
  ['device', '📱 Giọng có sẵn của máy'],
];
const packs = new Map(); // pack → Set mã câu
const durs = new Map(); // pack → { mã: ms }
// Bộ đang dùng: bộ đã chọn nếu đã có, không thì bộ thu sẵn đầu tiên đang có, cuối cùng là giọng máy.
const pack = () => (guidePrefs.pack === 'device' || packs.get(guidePrefs.pack)?.size ? guidePrefs.pack
  : VOICE_PACKS.find(([k]) => packs.get(k)?.size)?.[0] ?? 'device');
export const activePack = pack;
export const availablePacks = () => VOICE_PACKS.filter(([k]) => k === 'device' || packs.get(k)?.size);
// Câu nào bộ đang dùng thiếu thì mượn bộ thu sẵn khác (hiếm), vẫn hơn giọng máy.
const packFor = (id) => { const p = pack(); if (p === 'device') return null; if (packs.get(p)?.has(id)) return p; return VOICE_PACKS.find(([k]) => packs.get(k)?.has(id))?.[0] ?? null; };
const clipUrl = (id) => new URL(`assets/voice/${packFor(id)}/${id}.m4a`, document.baseURI).href;
export const clipsReady = () => !!packs.get(pack())?.size;
export function loadClips(p = pack()) {
  if (p === 'device') return Promise.resolve(new Set());
  if (packs.has(p)) return Promise.resolve(packs.get(p));
  return fetch(new URL(`assets/voice/${p}/index.json`, document.baseURI).href).then((r) => (r.ok ? r.json() : [])).catch(() => [])
    .then((ids) => { // index.json: { mã: số mili-giây } (hoặc danh sách mã)
      const set = new Set(Array.isArray(ids) ? ids : Object.keys(ids));
      if (!Array.isArray(ids)) durs.set(p, ids);
      if (set.size) packs.set(p, set); return set; });
}
export const packsLoaded = typeof window !== 'undefined' ? Promise.all(VOICE_PACKS.map(([k]) => loadClips(k))) : Promise.resolve();
const hasClip = (t) => !!packFor(clipId(t));
const SILENT = 'data:audio/wav;base64,UklGRtQEAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YbAEAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIA=';
let voiceEl = null;
// Mở khóa âm thanh trong lần chạm (iPhone): phát 1 đoạn im lặng bằng chính phần tử sẽ dùng để đọc.
function unlockAudio() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* không hỗ trợ */ }
  if (!voiceEl) { voiceEl = new Audio(); voiceEl.preload = 'auto'; }
  voiceEl.src = SILENT; voiceEl.play().catch(() => {});
}
function playClip(t, onDone) {
  const el = voiceEl ?? (voiceEl = new Audio());
  let fin = false;
  const done = (r) => { if (fin) return; fin = true; el.onended = null; el.onerror = null; onDone(r); };
  el.onended = () => done('end'); el.onerror = () => done('err');
  el.src = clipUrl(clipId(t));
  el.playbackRate = guidePrefs.rate / 0.9; el.preservesPitch = true;
  el.play().catch(() => done('err'));
  return () => { el.pause(); done('cancel'); };
}

// ---------- Âm thanh ----------
export function bowl(ctx, when = 0, gain = 0.35) {
  const t = ctx.currentTime + when;
  [[220, 1], [528.7, 0.55], [880.4, 0.3], [1290, 0.16], [1810, 0.08]].forEach(([f, a], i) => {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    const lfo = ctx.createOscillator(); const lg = ctx.createGain(); lfo.frequency.value = 2.2 + i * 0.7; lg.gain.value = f * 0.0025;
    lfo.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain * a, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 7 - i);
    o.connect(g).connect(ctx.destination); o.start(t); lfo.start(t); o.stop(t + 7.2); lfo.stop(t + 7.2);
  });
}
// Âm báo nhịp thở: tiếng ngân nhẹ trượt lên khi hít vào, trượt xuống khi thở ra, im khi giữ.
function breathTone(ctx, kind, sec) {
  if (kind === 'hold') return;
  const t = ctx.currentTime; const up = kind === 'in';
  const o = ctx.createOscillator(); const g = ctx.createGain(); const f = ctx.createBiquadFilter();
  o.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 900;
  o.frequency.setValueAtTime(up ? 196 : 262, t); o.frequency.linearRampToValueAtTime(up ? 262 : 196, t + sec);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + Math.min(1.2, sec / 3));
  g.gain.setValueAtTime(0.05, t + sec * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
  o.connect(f).connect(g).connect(ctx.destination); o.start(t); o.stop(t + sec + 0.1);
}

// ---------- Dựng kịch bản: co giãn khoảng lặng cho vừa số phút đã chọn ----------
const BELL_S = 6;
const segSec = (s) => (typeof s === 'string' ? sentences(s).reduce((a, x) => a + speechMs(x) / 1000 + 0.7, 0) + 0.8
  : s[0] === 'bell' ? BELL_S : s[0] === 'br' ? s[1] * (s[2] + s[3] + s[4] + s[5]) : s[1]);
export const estimateSec = (segs) => segs.reduce((a, s) => a + segSec(s), 0);

export const DEF_REMIND = [
  'Nếu tâm trí đã trôi đi đâu đó, không sao cả. Nhẹ nhàng đưa sự chú ý trở về hơi thở.',
  'Chỉ cần thở. Không cần làm gì khác.',
  'Cảm nhận hơi thở đi vào, và hơi thở đi ra.',
  'Mỗi lần nhận ra mình lạc đi rồi quay về, là một lần bạn đang tập luyện rất tốt.',
  'Thả lỏng đôi vai. Thả lỏng quai hàm.',
  'Bạn đang làm rất tốt. Cứ tiếp tục ở đây, cùng hơi thở.',
];

export function compile(segs, minutes, remind = DEF_REMIND) {
  if (!minutes) return segs;
  const target = minutes * 60;
  const flex = segs.reduce((a, s) => a + (Array.isArray(s) && s[0] === '~' ? s[1] : 0), 0);
  const fixed = estimateSec(segs) - flex;
  const k = flex ? Math.max(0.5, Math.min(8, (target - fixed) / flex)) : 1;
  const out = []; let ri = Math.floor(Math.random() * remind.length);
  for (const s of segs) {
    if (!(Array.isArray(s) && s[0] === '~')) { out.push(s); continue; }
    let left = Math.round(s[1] * k);
    // Khoảng lặng dài: cứ ~70 giây nhắc khẽ một câu để không bị lạc.
    while (left > 95) { out.push(['.', 60]); out.push(remind[ri++ % remind.length]); left -= 60 + 6; }
    out.push(['.', Math.max(2, left)]);
  }
  return out;
}

// ---------- Trình phát ----------
let live = null;
export const guideActive = () => !!live;

/** session: { id, title, icon, segs, remind?, bellEnd? = true }. Trả Promise<{ seconds, completed, feel }>. */
export function playGuide(session, { minutes = null, onEnd } = {}) {
  if (live) return null;
  // iPhone chỉ cho đọc khi bắt đầu từ một lần chạm → mở khóa giọng & âm thanh ngay trong lần bấm.
  unlockAudio();
  const ctx = new AudioContext();
  if (ctx.state === 'suspended') ctx.resume();
  if (TTS && pack() === 'device') { if (speechSynthesis.speaking) speechSynthesis.cancel(); speechSynthesis.resume?.(); const u = new SpeechSynthesisUtterance('Mình bắt đầu nhé.'); u.lang = 'vi-VN'; const v = pickVoice(); if (v) u.voice = v; speechSynthesis.speak(u); }
  const segs = compile(session.segs, minutes, session.remind ?? DEF_REMIND);
  const total = Math.max(1, estimateSec(segs));
  const voice = pickVoice();
  const st = { paused: false, stopped: false, skip: false, cancelCur: null, elapsed: 0, lastT: Date.now() };

  const circle = h('div', { class: 'breath-circle slow' }, h('span', { class: 'breath-label' }, ''));
  const label = circle.querySelector('.breath-label');
  const line = h('p', { class: 'guide-line', 'aria-live': 'polite' }, 'Chuẩn bị…');
  const bar = h('span', { style: 'width:0%' });
  const timeEl = h('span', { class: 'guide-time' });
  const pauseBtn = h('button', { class: 'chip', onclick: () => (st.paused ? resume() : pause()) }, '⏸ Tạm dừng');
  const shade = h('div', { class: 'guide-shade', hidden: true },
    h('p', {}, 'Màn hình đang tối để bạn nhắm mắt / bỏ túi.'), h('p', { class: 'small' }, 'Chạm và giữ 1 giây để hiện lại'));
  const dlg = h('dialog', { class: 'meditate guide', 'aria-label': session.title },
    h('div', { class: 'guide-top' }, h('span', {}, `${session.icon ?? '🎧'} ${session.title}`),
      h('button', { class: 'lb-close', 'aria-label': 'Kết thúc', onclick: () => stop(false) }, '✕')),
    h('div', { class: 'med-body' }, circle, line,
      h('div', { class: 'guide-prog' }, h('div', { class: 'progress' }, bar), timeEl),
      h('div', { class: 'presets guide-ctl' }, pauseBtn,
        h('button', { class: 'chip', title: 'Bỏ qua đoạn đang đọc / khoảng lặng', onclick: () => { st.skip = true; st.cancelCur?.(); } }, '⏭ Bỏ qua'),
        h('button', { class: 'chip', onclick: () => { shade.hidden = false; } }, '🌑 Tắt sáng'),
        h('button', { class: 'chip', onclick: () => stop(false) }, '■ Kết thúc')),
      clipsReady() && pack() !== 'device' ? null
        : !TTS ? h('p', { class: 'small' }, 'Trình duyệt này không đọc được thành tiếng — bạn đọc lời hướng dẫn trên màn hình nhé.')
        : !voice ? h('p', { class: 'small' }, '⚠️ Máy chưa có giọng tiếng Việt nên giọng đọc có thể lạ. Xem cách cài ở mục "Giọng đọc".') : null),
    shade);
  // Chạm giữ 1 giây mới tắt màn tối → bỏ túi khi đi bộ không lỡ bấm.
  let holdT = null;
  shade.addEventListener('pointerdown', () => { holdT = setTimeout(() => { shade.hidden = true; }, 1000); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => shade.addEventListener(ev, () => clearTimeout(holdT)));
  document.body.append(dlg); dlg.showModal();
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); if (!shade.hidden) return; stop(false); });

  let lock = null;
  const getLock = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* không giữ được */ } };
  getLock();
  // Khóa màn hình / chuyển app thì giọng máy bị ngắt → tự tạm dừng, quay lại thì đọc tiếp đúng câu đó.
  const onVis = () => { if (document.hidden) { if (!st.paused) { pause(); st.autoPaused = true; } } else { getLock(); if (st.autoPaused) { st.autoPaused = false; resume(); } } };
  document.addEventListener('visibilitychange', onVis);

  const amb = session.amb ?? guidePrefs.amb;
  let sound = null; let bgm = null;
  (async () => {
    sound = await import('../room/soundscape.js'); bgm = await import('../bgm/bgm.js');
    if (st.stopped) return;
    bgm.block('guide');
    if (amb) sound.applyMix({ [amb]: guidePrefs.ambVol });
  })();

  const clock = setInterval(() => {
    const now = Date.now(); if (!st.paused) st.elapsed += (now - st.lastT) / 1000; st.lastT = now;
    const left = Math.max(0, total - st.elapsed);
    bar.style.width = `${Math.min(100, (st.elapsed / total) * 100)}%`;
    timeEl.textContent = `còn ~${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
  }, 500);

  function pause() { st.paused = true; pauseBtn.textContent = '▶ Tiếp tục'; st.cancelCur?.(); voiceEl?.pause(); if (TTS) speechSynthesis.cancel(); sound?.applyMix({}); }
  function resume() { st.paused = false; st.lastT = Date.now(); pauseBtn.textContent = '⏸ Tạm dừng'; if (amb && sound) sound.applyMix({ [amb]: guidePrefs.ambVol }); if (ctx.state === 'suspended') ctx.resume(); }
  const waitRun = async () => { while (st.paused && !st.stopped) await new Promise((r) => setTimeout(r, 200)); };
  async function sleep(ms) {
    let left = ms;
    while (left > 0 && !st.stopped && !st.skip) {
      if (st.paused) { await waitRun(); continue; }
      const t = Math.min(left, 200); await new Promise((r) => setTimeout(r, t)); if (!st.paused) left -= t;
    }
  }
  function utter(text) {
    return new Promise((res) => {
      if (hasClip(text)) {
        const wd = setTimeout(() => { st.cancelCur?.(); }, speechMs(text) * 3 + 8000);
        st.cancelCur = playClip(text, (r) => { clearTimeout(wd); st.cancelCur = null; if (r === 'err') noteFail(); res(r); });
        return;
      }
      if (!TTS) { sleep(speechMs(text)).then(() => res('end')); return; }
      let fin = false;
      const done = (r) => { if (fin) return; fin = true; clearTimeout(wd); st.cancelCur = null; res(r); };
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voice?.lang ?? 'vi-VN'; if (voice) u.voice = voice; u.rate = guidePrefs.rate; u.pitch = 1;
      u.onend = () => done('end'); u.onerror = () => done('err');
      const wd = setTimeout(() => done('timeout'), speechMs(text) * 2.5 + 5000);
      st.cancelCur = () => { speechSynthesis.cancel(); done('cancel'); };
      speechSynthesis.speak(u);
    });
  }
  async function say(text) {
    line.textContent = text;
    for (const s of sentences(text)) {
      for (;;) {
        await waitRun(); if (st.stopped || st.skip) return;
        const r = await utter(s);
        if (st.stopped || st.skip) return;
        if (r === 'cancel' && st.paused) continue; // bị tạm dừng giữa câu → đọc lại câu đó
        break;
      }
      await sleep(650);
    }
    await sleep(700);
  }
  const quick = (w) => { if (st.paused) return; if (hasClip(w)) { playClip(w, () => {}); return; } if (!TTS) return; const u = new SpeechSynthesisUtterance(w); u.lang = voice?.lang ?? 'vi-VN'; if (voice) u.voice = voice; u.rate = Math.min(1, guidePrefs.rate); speechSynthesis.speak(u); };
  async function breathe([, cycles, inS, holdS, outS, hold2S, voiced = 3]) {
    circle.classList.remove('slow');
    const ph = [['Hít vào', inS, 'in'], ['Giữ', holdS, 'hold'], ['Thở ra', outS, 'out'], ['Giữ', hold2S, 'hold']].filter((p) => p[1] > 0);
    for (let c = 0; c < cycles && !st.stopped && !st.skip; c++) {
      for (const [name, sec, kind] of ph) {
        await waitRun(); if (st.stopped || st.skip) break;
        label.textContent = name; circle.style.transitionDuration = `${sec}s`;
        circle.classList.toggle('big', kind === 'in' || (kind === 'hold' && circle.classList.contains('big')));
        if (guidePrefs.cue) breathTone(ctx, kind, sec);
        if (c < voiced || guidePrefs.countAll) quick(name);
        line.textContent = c < voiced ? `${name}… (${sec} giây)` : `Vòng ${c + 1}/${cycles} · ${name}`;
        await sleep(sec * 1000);
      }
    }
    circle.classList.remove('big'); circle.classList.add('slow'); label.textContent = ''; circle.style.transitionDuration = '';
  }

  let fails = 0;
  const warn = h('p', { class: 'small guide-warn', hidden: true }, '⚠️ Không phát được giọng đọc. Kiểm tra âm lượng, hoặc thử tắt chế độ im lặng.');
  dlg.querySelector('.med-body').append(warn);
  function noteFail() { if (++fails >= 2) warn.hidden = false; }
  let resolveEnd; const ended = new Promise((r) => { resolveEnd = r; });
  (async () => {
    await new Promise((r) => setTimeout(r, 600));
    for (const s of segs) {
      if (st.stopped) break;
      st.skip = false;
      if (typeof s === 'string') await say(s);
      else if (s[0] === 'bell') { bowl(ctx, 0, 0.35); await sleep(BELL_S * 1000); }
      else if (s[0] === 'br') await breathe(s);
      else { line.textContent = s[1] >= 20 ? '· · ·' : line.textContent; await sleep(s[1] * 1000); }
    }
    if (!st.stopped) { if (session.bellEnd !== false) bowl(ctx, 0, 0.4); stop(true); }
  })();

  function stop(completed) {
    if (st.stopped) return;
    st.stopped = true; clearInterval(clock); st.cancelCur?.(); voiceEl?.pause(); if (TTS) speechSynthesis.cancel();
    document.removeEventListener('visibilitychange', onVis);
    sound?.stopAll(); bgm?.unblock('guide');
    try { lock?.release(); } catch { /* đã nhả */ }
    setTimeout(() => ctx.close(), 8000);
    live = null;
    const seconds = Math.round(st.elapsed);
    const finish = (feel) => { dlg.close(); dlg.remove(); const res = { seconds, completed, feel }; resolveEnd(res); onEnd?.(res); };
    if (seconds < 45) { finish(null); return; }
    // Hỏi thăm sau buổi tập như một người đồng hành.
    const body = dlg.querySelector('.med-body'); shade.hidden = true;
    body.replaceChildren(
      h('div', { class: 'guide-done' },
        h('h3', {}, completed ? '🪷 Buổi thực hành đã xong' : '🪷 Mình dừng ở đây nhé'),
        h('p', {}, 'Từ từ thôi, chưa cần đứng dậy ngay. So với lúc bắt đầu, bây giờ bạn thấy thế nào?'),
        h('div', { class: 'presets guide-feel' }, FEELS.map(([k, l]) => h('button', { class: 'chip', onclick: () => finish(k) }, l))),
        h('button', { class: 'chip', onclick: () => finish(null) }, 'Bỏ qua')));
  }
  live = { stop };
  return ended;
}
export const FEELS = [['much', '😌 Nhẹ nhõm hơn nhiều'], ['bit', '🙂 Nhẹ hơn chút'], ['same', '😐 Như cũ'], ['worse', '😣 Khó chịu hơn']];

// Nghe thử giọng.
export function previewVoice(text = 'Xin chào. Mình sẽ cùng bạn hít thở thật chậm, và thả lỏng cơ thể.', onResult) {
  if (hasClip(text)) { unlockAudio(); setTimeout(() => playClip(text, (r) => onResult?.(r)), 200); return true; }
  if (!TTS) return false;
  speechSynthesis.cancel();
  const v = pickVoice(); const u = new SpeechSynthesisUtterance(text);
  u.lang = v?.lang ?? 'vi-VN'; if (v) u.voice = v; u.rate = guidePrefs.rate;
  speechSynthesis.speak(u); return true;
}
