// P46: Góc tĩnh tâm — thiền (hẹn giờ + hướng dẫn hơi thở + chuông + âm thanh thiên nhiên),
// thực hành chánh niệm từng bước, nhật ký biết ơn, manifest (câu khẳng định, 3-6-9, scripting).
// Dữ liệu: cài đặt 'mind' (đồng bộ giữa các máy) + sự kiện 'meditation_done' / 'mindful_done' để thống kê & thưởng xu.
import { h, mount } from '../../ui/dom.js';
import { relaxCard } from '../habits/relax.js';
import { subnav } from '../../ui/subnav.js';
import { toast } from '../../ui/toast.js';
import { getSetting, setSetting } from '../../core/db.js';
import { logEvent, notifyChange, queryEvents } from '../../core/events.js';
import { todayKey, dayOf } from '../../core/time.js';
import { addDays } from '../../core/dates.js';

const DEF = { gratitude: {}, affirmations: null, intention: '', i369: {}, scripts: [] };
export async function mindData() { return { ...DEF, ...((await getSetting('mind')) ?? {}) }; }
const saveMind = async (m) => { await setSetting('mind', m); notifyChange(); };

export const DEFAULT_AFFIRMATIONS = [
  'Mình xứng đáng với tình yêu, sự bình an và những điều tốt đẹp.',
  'Mỗi ngày mình đều tiến bộ hơn một chút.',
  'Mình bình tĩnh, tự tin và làm chủ cuộc sống của mình.',
  'Tiền bạc đến với mình dễ dàng và mình dùng nó khôn ngoan.',
  'Cơ thể mình khỏe mạnh, tràn đầy năng lượng.',
  'Mình đủ giỏi để đạt band IELTS mình mong muốn.',
  'Mình biết ơn những gì đang có và mở lòng đón nhận nhiều hơn.',
];

// ---------- Thiền ----------
export { PATTERNS } from './mind-patterns.js';
import { PATTERNS } from './mind-patterns.js';
import { bowl, playGuide, guidePrefs, saveGuidePrefs, viVoices, previewVoice, ttsSupported, availablePacks, activePack, packsLoaded } from './guide.js';
packsLoaded.then(() => notifyChange());
import { PRACTICES, SERIES, POSTURES, timerScript, CHECKIN, findSession } from './guide-scripts.js';
const AMBIENCE = [['', '🔇 Yên lặng'], ['rain', '🌧️ Mưa'], ['stream', '💧 Suối'], ['waves', '🌊 Sóng'], ['birds', '🐦 Chim rừng'], ['night', '🦗 Đêm'], ['fire', '🔥 Lửa trại']];
let medPrefs = { minutes: 5, pattern: 'calm', amb: 'rain', voice: true, posture: 'sit' };
try { medPrefs = { ...medPrefs, ...JSON.parse(localStorage.getItem('meditate') ?? '{}') }; } catch { /* mặc định */ }
const saveMed = () => { try { localStorage.setItem('meditate', JSON.stringify(medPrefs)); } catch { /* bỏ qua */ } };

let session = null;
export async function startMeditation() {
  if (session) return;
  const { minutes, pattern, amb } = medPrefs;
  if (medPrefs.voice) {
    // Có giọng hướng dẫn: gọi trình phát ngay trong lần bấm (iPhone mới cho đọc).
    const posture = medPrefs.posture ?? 'sit';
    const run = playGuide({ id: 'timer', icon: '🪷', title: `Thiền ${minutes} phút · ${PATTERNS[pattern].name}`, amb, segs: timerScript(pattern, minutes, posture) }, { minutes });
    if (!run) return;
    const res = await run;
    await afterGuide(res, { guide: 'timer', pattern, posture });
    return;
  }
  const ctx = new AudioContext();
  const sound = await import('../room/soundscape.js');
  const bgm = await import('../bgm/bgm.js');
  bgm.block('meditate');
  if (amb) sound.applyMix({ [amb]: 0.55 });
  bowl(ctx);
  let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch { /* không giữ được màn hình */ }
  const start = Date.now(); const total = minutes * 60_000;
  const circle = h('div', { class: 'breath-circle' }, h('span', { class: 'breath-label' }, 'Bắt đầu'));
  const timeEl = h('div', { class: 'med-time' });
  const hint = h('p', { class: 'med-hint' }, PATTERNS[pattern].hint);
  const dlg = h('dialog', { class: 'meditate', 'aria-label': 'Đang thiền' },
    h('button', { class: 'lb-close', 'aria-label': 'Kết thúc', onclick: () => finish(false) }, '✕'),
    h('div', { class: 'med-body' }, circle, timeEl, hint,
      h('button', { class: 'chip', onclick: () => finish(false) }, 'Kết thúc sớm')));
  document.body.append(dlg); dlg.showModal();
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); finish(false); });
  const phases = PATTERNS[pattern].phases;
  let pi = -1; let phaseEnd = 0;
  const label = circle.querySelector('.breath-label');
  const tick = () => {
    const now = Date.now(); const left = Math.max(0, total - (now - start));
    timeEl.textContent = `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`;
    if (phases && now >= phaseEnd) {
      pi = (pi + 1) % phases.length;
      const [name, sec, big] = phases[pi];
      phaseEnd = now + sec * 1000;
      label.textContent = name;
      circle.style.transitionDuration = `${sec}s`;
      circle.classList.toggle('big', !!big);
    } else if (!phases && pi < 0) { pi = 0; label.textContent = 'Thở tự nhiên'; circle.classList.add('big', 'slow'); }
    if (left <= 0) finish(true);
  };
  const timer = setInterval(tick, 250); tick();
  async function finish(done) {
    if (!session) return;
    clearInterval(timer); session = null;
    const mins = Math.round((Date.now() - start) / 60000);
    if (done) bowl(ctx, 0, 0.4);
    sound.stopAll(); bgm.unblock('meditate');
    try { await lock?.release(); } catch { /* đã nhả */ }
    setTimeout(() => ctx.close(), 8000);
    dlg.close(); dlg.remove();
    if (mins >= 1) {
      await logEvent('meditation_done', { minutes: mins, pattern, day: todayKey() });
      toast(done ? `🧘 Xong ${mins} phút thiền. Cảm ơn bạn đã dành thời gian cho chính mình.` : `🧘 Đã ghi ${mins} phút thiền.`);
    } else toast('Buổi thiền ngắn quá nên chưa ghi lại. Lần sau thử ít nhất 1 phút nhé.');
    notifyChange();
  }
  session = { finish };
}

// ---------- Thiền có hướng dẫn (bài lẻ & chuỗi) ----------
let checkFeel = null; let openSeries = null; let pickSess = null; let feedback = null; let showVoice = false;
const FEEDBACK = {
  much: 'Tuyệt quá. Hãy nhớ cảm giác nhẹ nhõm này. Càng tập, bạn càng quay về được nó nhanh hơn.',
  bit: 'Nhẹ hơn một chút cũng là tiến bộ thật sự. Mỗi buổi là một hạt giống nhỏ.',
  same: 'Không sao cả. Thiền không phải lúc nào cũng thấy khác ngay. Giống tập thể dục, hiệu quả đến dần qua nhiều ngày.',
  worse: 'Cảm ơn bạn đã thành thật. Đôi khi lúc lắng xuống, những cảm xúc bị dồn nén mới trồi lên. Đó không phải là bạn làm sai. Thử bài "Neo giác quan 5-4-3-2-1", uống một ly nước ấm, hoặc nhắn cho một người bạn tin tưởng. Nếu cảm giác nặng nề kéo dài nhiều ngày, hãy tìm gặp chuyên gia tâm lý nhé.',
};
const sessPrefs = (() => { try { return JSON.parse(localStorage.getItem('guideSess') ?? '{}'); } catch { return {}; } })();
const saveSessPrefs = () => { try { localStorage.setItem('guideSess', JSON.stringify(sessPrefs)); } catch { /* bỏ qua */ } };
if (ttsSupported()) { let n = viVoices().length; speechSynthesis.addEventListener?.('voiceschanged', () => { const m = viVoices().length; if (m !== n) { n = m; notifyChange(); } }); }

async function afterGuide(res, extra) {
  if (!res) return;
  const mins = Math.round(res.seconds / 60);
  if (mins >= 1) await logEvent('meditation_done', { minutes: mins, guided: true, feel: res.feel, before: checkFeel, day: todayKey(), ...extra });
  feedback = res.feel ? FEEDBACK[res.feel] : null;
  if (mins < 1) toast('Buổi tập ngắn quá nên chưa ghi lại. Lần sau thử ít nhất 1 phút nhé.');
  else if (!feedback) toast(`🧘 Đã ghi ${mins} phút. Cảm ơn bạn đã dành thời gian cho chính mình.`);
  notifyChange();
}

function runSession(id) {
  const f = findSession(id); if (!f) return;
  const { s, series, dayIdx } = f;
  const pref = sessPrefs[id] ?? {};
  const posture = s.postures.includes(pref.posture) ? pref.posture : s.postures[0];
  const minutes = s.lengths ? (s.lengths.includes(pref.min) ? pref.min : s.min) : null;
  const run = playGuide({ id, icon: series?.icon ?? s.icon, title: series ? `${series.title} · Ngày ${dayIdx + 1}: ${s.title}` : s.title, segs: s.body(posture), remind: s.remind, bellEnd: s.bellEnd }, { minutes });
  if (!run) return;
  run.then(async (res) => {
    if (!series && res.seconds >= 60) await logEvent('mindful_done', { practice: id, day: todayKey() });
    if (series && (res.completed || res.seconds >= (minutes ?? s.min) * 60 * 0.75)) {
      const mm = await mindData();
      mm.series = { ...(mm.series ?? {}), [series.id]: { ...(mm.series?.[series.id] ?? {}), [id]: todayKey() } };
      await setSetting('mind', mm);
      const n = Object.keys(mm.series[series.id]).length;
      if (n === series.days.length) toast(`🎉 Bạn đã đi trọn chuỗi "${series.title}". Thật đáng tự hào!`, { duration: 8000 });
    }
    await afterGuide(res, { guide: id, series: series?.id, posture });
  });
}

// Bảng chọn tư thế & độ dài cho một bài, hiện ngay dưới thẻ bài.
function launchPanel(id) {
  const { s, series } = findSession(id);
  const pref = sessPrefs[id] ?? {};
  const posture = s.postures.includes(pref.posture) ? pref.posture : s.postures[0];
  const min = s.lengths ? (s.lengths.includes(pref.min) ? pref.min : s.min) : s.min;
  const set = (k, v) => { sessPrefs[id] = { ...pref, posture, min, [k]: v }; saveSessPrefs(); notifyChange(); };
  return h('div', { class: 'launch' },
    h('p', { class: 'small' }, h('b', {}, `${series ? '' : `${s.icon} `}${s.title}`), ` · ${s.desc}`),
    s.postures.length > 1 ? h('div', { class: 'presets' }, s.postures.map((k) => h('button', { class: `chip${posture === k ? ' on' : ''}`, onclick: () => set('posture', k) }, POSTURES[k]))) : h('p', { class: 'muted small' }, `Tư thế: ${POSTURES[posture]}`),
    s.lengths ? h('div', { class: 'presets' }, s.lengths.map((n) => h('button', { class: `chip${min === n ? ' on' : ''}`, onclick: () => set('min', n) }, `${n} phút`))) : null,
    h('button', { class: 'btn big-btn', onclick: () => runSession(id) }, `🎧 Bắt đầu · ${min} phút`),
    h('p', { class: 'muted small' }, posture === 'walk' ? 'Đeo tai nghe, bỏ điện thoại vào túi. Bấm "🌑 Tắt sáng" để màn hình tối, khỏi lỡ chạm.' : 'Đeo tai nghe sẽ nghe rõ hơn. Bấm xong cứ nhắm mắt, mình sẽ dẫn bạn từ đầu đến cuối.'));
}

function voicePanel() {
  const vs = viVoices();
  const RATES = [[0.8, 'Chậm'], [0.9, 'Vừa'], [1, 'Bình thường']];
  const VOLS = [[0.2, 'Nhỏ'], [0.35, 'Vừa'], [0.55, 'To']];
  const set = (p) => { saveGuidePrefs(p); notifyChange(); };
  const dev = activePack() === 'device';
  return h('div', { class: 'voice-panel' },
    h('div', { class: 'presets' }, availablePacks().map(([k, l]) => h('button', { class: `chip${activePack() === k ? ' on' : ''}`, onclick: () => { set({ pack: k }); setTimeout(() => previewVoice(), 300); } }, l))),
    !dev ? h('p', { class: 'muted small' }, 'Giọng thu sẵn đi kèm app: nghe được trên mọi máy, kể cả khi máy để chế độ im lặng. Lần đầu nghe mỗi bài cần mạng; nghe rồi thì lần sau không cần.')
    : !ttsSupported() ? h('p', { class: 'small' }, '⚠️ Trình duyệt này không hỗ trợ đọc thành tiếng. Hãy mở app bằng Safari (iPhone) hoặc Chrome (Android).')
      : vs.length ? h('label', { class: 'small' }, 'Giọng đọc ',
        h('select', { class: 'input', onchange: (e) => set({ voice: e.target.value }) }, vs.map((v) => h('option', { value: v.name, selected: v.name === (guidePrefs.voice || vs[0].name) }, v.name.replace(/Microsoft |Google |\(.*?\)/g, '').trim() || v.name))))
        : h('div', { class: 'small voice-help' }, h('b', {}, '⚠️ Máy chưa có giọng tiếng Việt.'), ' Cài thêm (miễn phí) rồi mở lại app:',
          h('ul', {},
            h('li', {}, 'iPhone/iPad: Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → Tiếng Việt → tải giọng "Linh".'),
            h('li', {}, 'Android: Cài đặt → Hệ thống → Ngôn ngữ → Chuyển văn bản thành giọng nói → Google → cài dữ liệu Tiếng Việt.'),
            h('li', {}, 'Máy tính: dùng Microsoft Edge (có sẵn giọng "HoaiMy" rất tự nhiên), hoặc Windows: Cài đặt → Thời gian & ngôn ngữ → Giọng nói → thêm Tiếng Việt.'))),
    h('div', { class: 'presets' }, h('span', { class: 'small' }, 'Tốc độ:'), RATES.map(([r, l]) => h('button', { class: `chip${guidePrefs.rate === r ? ' on' : ''}`, onclick: () => set({ rate: r }) }, l)),
      h('button', { class: 'chip', onclick: () => previewVoice() }, '🔊 Nghe thử')),
    h('div', { class: 'presets' }, h('span', { class: 'small' }, 'Âm nền:'), AMBIENCE.map(([k, l]) => h('button', { class: `chip${guidePrefs.amb === k ? ' on' : ''}`, onclick: () => set({ amb: k }) }, l))),
    h('div', { class: 'presets' }, h('span', { class: 'small' }, 'Âm lượng nền:'), VOLS.map(([v, l]) => h('button', { class: `chip${guidePrefs.ambVol === v ? ' on' : ''}`, onclick: () => set({ ambVol: v }) }, l))),
    h('label', { class: 'small check' }, h('input', { type: 'checkbox', checked: guidePrefs.cue, onchange: (e) => set({ cue: e.target.checked }) }), ' Tiếng ngân báo nhịp thở (lên = hít vào, xuống = thở ra)'),
    h('label', { class: 'small check' }, h('input', { type: 'checkbox', checked: guidePrefs.countAll, onchange: (e) => set({ countAll: e.target.checked }) }), ' Đọc "hít vào, thở ra" suốt buổi (thay vì chỉ vài vòng đầu)'),
    h('p', { class: 'muted small' }, 'Giọng đọc chạy ngay trên máy bạn, không gửi gì lên mạng. Giữ app mở trong lúc nghe: nếu khóa màn hình, buổi tập tự tạm dừng và đọc tiếp khi bạn mở lại.'));
}

function guideCards(m) {
  const done = m.series ?? {};
  const ci = CHECKIN.find((c) => c.k === checkFeel);
  return [
    h('section', { class: 'card companion' },
      h('h3', {}, '🤍 Bạn đang thấy thế nào?'),
      feedback ? h('div', { class: 'coach-say' }, h('p', {}, feedback), h('button', { class: 'chip', onclick: () => { feedback = null; notifyChange(); } }, 'Cảm ơn')) : null,
      h('div', { class: 'presets' }, CHECKIN.map((c) => h('button', { class: `chip${checkFeel === c.k ? ' on' : ''}`, onclick: () => { checkFeel = checkFeel === c.k ? null : c.k; pickSess = null; notifyChange(); } }, c.l))),
      ci ? h('div', { class: 'coach-say' }, h('p', {}, ci.say),
        h('div', { class: 'practice-grid' }, ci.picks.map((id) => { const f = findSession(id); return h('button', { class: `practice-card${pickSess === id ? ' on' : ''}`, onclick: () => { pickSess = pickSess === id ? null : id; notifyChange(); } },
          h('span', { class: 'big-icon' }, f.series?.icon ?? f.s.icon), h('b', {}, f.s.title), h('small', { class: 'muted' }, f.series ? `${f.series.title} · ngày ${f.dayIdx + 1}` : `${f.s.min} phút`)); })),
        pickSess && ci.picks.includes(pickSess) ? launchPanel(pickSess) : null) : null),

    h('section', { class: 'card' },
      h('h3', {}, '🌿 Thực hành chánh niệm có hướng dẫn'),
      h('p', { class: 'muted small' }, 'Chọn một bài, bấm bắt đầu rồi cứ nhắm mắt (hoặc bỏ điện thoại vào túi khi đi bộ). Giọng hướng dẫn tiếng Việt sẽ dẫn bạn từng bước, không cần nhìn màn hình.'),
      h('div', { class: 'practice-grid' }, PRACTICES.map((p) => h('button', { class: `practice-card${pickSess === p.id && !ci?.picks.includes(p.id) ? ' on' : ''}`, onclick: () => { pickSess = pickSess === p.id ? null : p.id; notifyChange(); } },
        h('span', { class: 'big-icon' }, p.icon), h('b', {}, p.title), h('small', { class: 'muted' }, `${p.min} phút · ${p.postures.map((k) => POSTURES[k].split(' ')[0]).join(' ')}`)))),
      pickSess && PRACTICES.some((p) => p.id === pickSess) && !ci?.picks.includes(pickSess) ? launchPanel(pickSess) : null,
      h('details', { class: 'voice-set', open: showVoice, ontoggle: (e) => { showVoice = e.target.open; } }, h('summary', { class: 'small' }, '🎙️ Giọng đọc & âm thanh'), voicePanel())),

    h('section', { class: 'card' },
      h('h3', {}, '📿 Chuỗi thiền'),
      h('p', { class: 'muted small' }, 'Mỗi chuỗi là một hành trình nhỏ, mỗi ngày một bài. Nên tập theo thứ tự, mỗi ngày một bài, nhưng bạn có thể chọn bài bất kỳ.'),
      h('div', { class: 'series-list' }, SERIES.map((se) => {
        const d = done[se.id] ?? {};
        const n = se.days.filter((x) => d[x.id]).length;
        const next = se.days.find((x) => !d[x.id]) ?? se.days[0];
        const isOpen = openSeries === se.id;
        return h('div', { class: `series${isOpen ? ' open' : ''}` },
          h('button', { class: 'series-head', onclick: () => { openSeries = isOpen ? null : se.id; pickSess = isOpen ? null : next.id; notifyChange(); } },
            h('span', { class: 'big-icon' }, se.icon),
            h('span', { class: 'grow' }, h('b', {}, se.title), h('small', { class: 'muted' }, ` · ${se.days.length} bài`), h('br'), h('small', { class: 'muted' }, se.desc)),
            h('span', { class: 'series-prog' }, `${n}/${se.days.length}`)),
          h('div', { class: 'progress' }, h('span', { style: `width:${(n / se.days.length) * 100}%` })),
          isOpen ? h('div', { class: 'series-body' },
            se.note ? h('p', { class: 'small series-note' }, `🩺 ${se.note}`) : null,
            h('ol', { class: 'series-days' }, se.days.map((x, i) => h('li', {},
              h('button', { class: `series-day${pickSess === x.id ? ' on' : ''}${d[x.id] ? ' done' : ''}`, onclick: () => { pickSess = x.id; notifyChange(); } },
                h('span', { class: 'sd-num' }, d[x.id] ? '✓' : String(i + 1)), h('span', { class: 'grow' }, h('b', {}, x.title), h('br'), h('small', { class: 'muted' }, x.desc)),
                x.id === next.id && n < se.days.length ? h('small', { class: 'sd-next' }, 'Tiếp theo') : null),
              pickSess === x.id ? launchPanel(x.id) : null))),
            n === se.days.length ? h('p', { class: 'small' }, '🎉 Bạn đã đi trọn chuỗi này. Có thể tập lại bất cứ lúc nào.') : null) : null);
      }))),
  ];
}

// ---------- Thống kê ----------
async function stats() {
  const med = await queryEvents('meditation_done');
  const today = todayKey();
  const days = new Set(med.map((e) => e.day ?? dayOf(e.at)));
  let streak = 0; for (let d = days.has(today) ? today : addDays(today, -1); days.has(d); d = addDays(d, -1)) streak++;
  const week = med.filter((e) => (e.day ?? dayOf(e.at)) > addDays(today, -7));
  const fe = med.filter((e) => e.feel && (e.day ?? dayOf(e.at)) > addDays(today, -30));
  const better = fe.length ? Math.round((fe.filter((e) => e.feel === 'much' || e.feel === 'bit').length / fe.length) * 100) : null;
  return { felt: fe.length, better, total: med.reduce((s, e) => s + (e.minutes ?? 0), 0), streak, weekMin: week.reduce((s, e) => s + (e.minutes ?? 0), 0), todayMin: med.filter((e) => (e.day ?? dayOf(e.at)) === today).reduce((s, e) => s + (e.minutes ?? 0), 0) };
}

export async function renderMindful(root) {
  const m = await mindData();
  const s = await stats();
  const today = todayKey();
  const grat = m.gratitude[today] ?? [];
  let G;

  mount(root,
    h('div', { class: 'view-head' }, subnav('health', 'mindful'), h('h2', {}, '🧘 Góc tĩnh tâm')),
    h('section', { class: 'card mind-hero' },
      h('div', { class: 'stat-row' },
        h('div', { class: 'stat' }, h('b', {}, `${s.todayMin} phút`), h('span', {}, 'thiền hôm nay')),
        h('div', { class: 'stat' }, h('b', {}, `${s.streak} ngày`), h('span', {}, 'liên tiếp')),
        h('div', { class: 'stat' }, h('b', {}, `${s.weekMin} phút`), h('span', {}, `7 ngày qua · tổng ${s.total} phút`))),
      s.better != null ? h('p', { class: 'muted small' }, `🌿 30 ngày qua: ${s.better}% số buổi bạn thấy nhẹ lòng hơn sau khi tập (${s.felt} buổi có hỏi thăm).`) : null),
    (G = guideCards(m))[0],

    h('section', { class: 'card' },
      h('h3', {}, '🪷 Thiền'),
      h('div', { class: 'med-setup' },
        h('div', {}, h('b', { class: 'small' }, 'Thời gian'),
          h('div', { class: 'presets' }, [3, 5, 10, 15, 20, 30].map((n) => h('button', { class: `chip${medPrefs.minutes === n ? ' on' : ''}`, onclick: () => { medPrefs.minutes = n; saveMed(); notifyChange(); } }, `${n} phút`)))),
        h('div', {}, h('b', { class: 'small' }, 'Hơi thở'),
          h('div', { class: 'presets' }, Object.entries(PATTERNS).map(([k, p]) => h('button', { class: `chip${medPrefs.pattern === k ? ' on' : ''}`, onclick: () => { medPrefs.pattern = k; saveMed(); notifyChange(); } }, p.name))),
          h('p', { class: 'muted small' }, PATTERNS[medPrefs.pattern].hint)),
        h('div', {}, h('b', { class: 'small' }, 'Âm thanh nền'),
          h('div', { class: 'presets' }, AMBIENCE.map(([k, l]) => h('button', { class: `chip${medPrefs.amb === k ? ' on' : ''}`, onclick: () => { medPrefs.amb = k; saveMed(); notifyChange(); } }, l)))),
        h('div', {}, h('b', { class: 'small' }, 'Giọng hướng dẫn tiếng Việt'),
          h('div', { class: 'presets' },
            h('button', { class: `chip${medPrefs.voice ? ' on' : ''}`, onclick: () => { medPrefs.voice = true; saveMed(); notifyChange(); } }, '🎧 Có lời dẫn'),
            h('button', { class: `chip${!medPrefs.voice ? ' on' : ''}`, onclick: () => { medPrefs.voice = false; saveMed(); notifyChange(); } }, '🔕 Chỉ chuông')),
          medPrefs.voice ? h('div', { class: 'presets' }, ['sit', 'lie', 'walk'].map((k) => h('button', { class: `chip${(medPrefs.posture ?? 'sit') === k ? ' on' : ''}`, onclick: () => { medPrefs.posture = k; saveMed(); notifyChange(); } }, POSTURES[k]))) : null,
          h('p', { class: 'muted small' }, medPrefs.voice ? 'Giọng đọc dẫn bạn vào buổi thiền, đọc nhịp thở vài vòng đầu, sau đó tiếng ngân lên/xuống báo hít vào/thở ra để bạn nhắm mắt vẫn theo được, thỉnh thoảng nhắc khẽ, và đưa bạn trở về lúc kết thúc.' : 'Chỉ có chuông lúc bắt đầu và kết thúc, nhịp thở hiện trên màn hình.'))),
      h('button', { class: 'btn big-btn', onclick: () => startMeditation() }, `▶ Bắt đầu thiền ${medPrefs.minutes} phút`),
      h('p', { class: 'muted small' }, 'Có tiếng chuông xoay khi bắt đầu và kết thúc. Nhạc nền app tự tạm dừng; màn hình được giữ sáng trong lúc thiền.')),


    G[1], G[2],
    h('section', { class: 'card' },
      h('h3', {}, '🙏 Biết ơn hôm nay'),
      h('p', { class: 'muted small' }, 'Viết 3 điều nhỏ bạn biết ơn. Nhỏ thôi cũng được: ly cà phê ngon, một tin nhắn dễ thương…'),
      grat.length ? h('ol', { class: 'grat-list' }, grat.map((g, i) => h('li', {}, g, h('button', { class: 'icon-btn', 'aria-label': 'Xóa', onclick: async () => { const mm = await mindData(); mm.gratitude[today] = (mm.gratitude[today] ?? []).filter((_, k) => k !== i); await saveMind(mm); } }, '✕')))) : null,
      grat.length < 3 ? h('form', {
        class: 'inline-form', onsubmit: async (e) => {
          e.preventDefault();
          const v = e.target.elements.g.value.trim(); if (!v) return;
          e.target.reset(); document.activeElement?.blur?.();
          const mm = await mindData(); mm.gratitude = { ...mm.gratitude, [today]: [...(mm.gratitude[today] ?? []), v] };
          await saveMind(mm);
          if ((mm.gratitude[today] ?? []).length === 3) { await logEvent('mindful_done', { practice: 'gratitude', day: today }); toast('🙏 Đủ 3 điều biết ơn hôm nay. Tuyệt vời!'); }
        },
      }, h('input', { class: 'input', name: 'g', placeholder: `Điều biết ơn thứ ${grat.length + 1}…`, maxlength: '200', 'aria-label': 'Điều biết ơn' }), h('button', { class: 'chip', type: 'submit' }, '+ Thêm'))
        : h('p', { class: 'small' }, '✨ Đủ 3 điều rồi. Hẹn mai nhé!'),
      (() => {
        const past = Object.entries(m.gratitude).filter(([d]) => d < today).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 7);
        return past.length ? h('details', {}, h('summary', { class: 'small' }, 'Những ngày trước'),
          h('ul', { class: 'log-list' }, past.map(([d, list]) => h('li', {}, h('span', { class: 'muted small' }, `${Number(d.slice(8))}/${Number(d.slice(5, 7))}`), h('span', { class: 'grow small' }, list.join(' · ')))))) : null;
      })()),
    relaxCard());
}

// ---------- Manifest ----------
const SLOTS = [['m', '🌅 Sáng', 3], ['a', '☀️ Chiều', 6], ['e', '🌙 Tối', 9]];
let edit369 = false; let pick369 = null;
// So khớp dễ dãi: bỏ dấu câu, hoa/thường, dấu tiếng Việt; cho phép sai chính tả nhỏ (≥ 80% giống).
const plain369 = (x) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
function similar(a, b) {
  const x = plain369(a); const y = plain369(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  const d = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i += 1) {
    let prev = d[0]; d[0] = i;
    for (let j = 1; j <= y.length; j += 1) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (x[i - 1] === y[j - 1] ? 0 : 1)); prev = t; }
  }
  return 1 - d[y.length] / Math.max(x.length, y.length);
}
export async function renderManifest(root) {
  const m = await mindData();
  const today = todayKey();
  const affs = m.affirmations ?? DEFAULT_AFFIRMATIONS;
  const dayIdx = Math.floor(new Date(today).getTime() / 864e5);
  const aff = affs.length ? affs[dayIdx % affs.length] : '';
  const c369 = m.i369[today] ?? { m: 0, a: 0, e: 0 };
  let streak = 0; for (let d = today; ; d = addDays(d, -1)) { const c = m.i369[d]; if (c && c.m >= 3 && c.a >= 6 && c.e >= 9) streak++; else if (d !== today) break; if (d < addDays(today, -400)) break; }
  const hour = new Date().getHours();
  const slotNow = hour < 12 ? 'm' : hour < 18 ? 'a' : 'e';

  mount(root,
    h('div', { class: 'view-head' }, subnav('health', 'manifest'), h('h2', {}, '✨ Manifest')),
    h('section', { class: 'card aff-card' },
      h('p', { class: 'muted small' }, 'Câu khẳng định hôm nay'),
      h('blockquote', { class: 'affirmation' }, aff || 'Thêm câu khẳng định của bạn bên dưới.'),
      h('p', { class: 'muted small' }, 'Đọc to 3 lần, chậm rãi, cảm nhận như điều đó đã là sự thật.'),
      h('details', {}, h('summary', { class: 'small' }, `Danh sách câu khẳng định (${affs.length})`),
        h('ul', { class: 'log-list' }, affs.map((a, i) => h('li', {}, h('span', { class: 'grow small' }, a),
          h('button', { class: 'icon-btn', 'aria-label': 'Xóa câu này', onclick: async () => { const mm = await mindData(); mm.affirmations = (mm.affirmations ?? DEFAULT_AFFIRMATIONS).filter((_, k) => k !== i); await saveMind(mm); } }, '✕')))),
        h('form', {
          class: 'inline-form', onsubmit: async (e) => {
            e.preventDefault(); const v = e.target.elements.a.value.trim(); if (!v) return;
            e.target.reset(); document.activeElement?.blur?.();
            const mm = await mindData(); mm.affirmations = [...(mm.affirmations ?? DEFAULT_AFFIRMATIONS), v]; await saveMind(mm);
          },
        }, h('input', { class: 'input', name: 'a', placeholder: 'VD: Mình là người kỷ luật và tự do tài chính', maxlength: '160', 'aria-label': 'Câu khẳng định mới' }), h('button', { class: 'chip', type: 'submit' }, '+ Thêm')))),

    h('section', { class: 'card m369' },
      h('div', { class: 'card-head' }, h('h3', {}, '🔢 Phương pháp 3-6-9'), streak ? h('span', { class: 'meta-chip' }, `🔥 ${streak} ngày đủ 3-6-9`) : null),
      h('p', { class: 'muted small' }, 'Viết điều ước của bạn ở thì hiện tại: 3 lần buổi sáng, 6 lần buổi chiều, 9 lần buổi tối. Nhiều người làm liên tục 33 hoặc 45 ngày.'),
      !m.intention || edit369 ? h('form', {
        class: 'inline-form', onsubmit: async (e) => {
          e.preventDefault(); const v = e.target.elements.i.value.trim();
          if (!v) { toast('Viết điều ước trước đã nhé'); return; }
          e.target.elements.i.defaultValue = ''; e.target.reset(); document.activeElement?.blur?.();
          edit369 = false;
          const mm = await mindData(); mm.intention = v; await saveMind(mm); toast('🌟 Đã lưu điều ước — giờ viết lại nó ở ô bên dưới để đếm số lần');
        },
      }, h('input', { class: 'input', name: 'i', value: m.intention, placeholder: 'Bước 1: điều ước, VD: Mình đã đạt IELTS 7.5 và rất tự hào.', maxlength: '200', 'aria-label': 'Điều ước 3-6-9' }),
        h('button', { class: 'chip', type: 'submit' }, '💾 Lưu điều ước'),
        m.intention ? h('button', { class: 'chip', type: 'button', onclick: () => { edit369 = false; notifyChange(); } }, 'Hủy') : null)
        : h('div', { class: 'wish369' }, h('span', { class: 'muted small' }, 'Điều ước của bạn'), h('blockquote', {}, m.intention),
          h('button', { class: 'link-btn small', onclick: () => { edit369 = true; notifyChange(); } }, '✏️ Đổi điều ước')),
      m.intention ? (() => {
        const slot = pick369 ?? slotNow;
        const need = SLOTS.find((x) => x[0] === slot)[2];
        const add = async (form, force = false) => {
          const v = form.elements.w.value;
          const mm = await mindData();
          form.parentNode.querySelector('.miss369')?.remove();
          if (!force && similar(v, mm.intention) < 0.8) {
            // báo ngay dưới ô (không đợi vẽ lại màn hình — đang gõ thì app hoãn vẽ lại)
            form.after(h('div', { class: 'insight miss369' }, 'Câu vừa gõ khác điều ước khá nhiều. ',
              h('button', { class: 'chip', type: 'button', onclick: () => add(form, true) }, 'Vẫn tính lần này'),
              h('button', { class: 'chip', type: 'button', onclick: (e) => { e.currentTarget.parentNode.remove(); form.elements.w.select(); } }, 'Gõ lại')));
            return;
          }
          const c = { m: 0, a: 0, e: 0, ...(mm.i369[today] ?? {}) }; c[slot] += 1;
          mm.i369 = { ...mm.i369, [today]: c };
          form.elements.w.defaultValue = ''; form.reset();
          if (c[slot] >= need) document.activeElement?.blur?.();
          await saveMind(mm);
          if (c.m >= 3 && c.a >= 6 && c.e >= 9) { await logEvent('mindful_done', { practice: '369', day: today }); toast('✨ Hoàn thành 3-6-9 hôm nay!'); }
          else toast(c[slot] >= need ? `✓ Xong phần ${SLOTS.find((x) => x[0] === slot)[1]} (${c[slot]}/${need})` : `✍️ Lần ${c[slot]}/${need} — đã lưu`);
        };
        return [
          h('div', { class: 'slots369', role: 'radiogroup', 'aria-label': 'Buổi' }, SLOTS.map(([k, label, n]) => h('button', {
            type: 'button', class: `slot369${k === slot ? ' now' : ''}${c369[k] >= n ? ' done' : ''}`, role: 'radio', 'aria-checked': String(k === slot),
            title: k === slotNow ? 'Buổi hiện tại' : 'Bấm để ghi cho buổi này (lỡ quên thì bù)', onclick: () => { pick369 = k === slotNow ? null : k; notifyChange(); },
          },
            h('b', {}, label), h('div', { class: 'dots' }, Array.from({ length: n }, (_, i) => h('span', { class: i < c369[k] ? 'on' : '' }))),
            h('small', {}, c369[k] >= n ? `✓ Xong ${c369[k]}/${n}` : `${c369[k]}/${n}`)))),
          slot !== slotNow ? h('p', { class: 'muted small' }, `Đang ghi bù cho buổi ${SLOTS.find((x) => x[0] === slot)[1]}.`) : null,
          c369[slot] < need ? h('form', {
            class: 'inline-form', onsubmit: (e) => { e.preventDefault(); add(e.target); },
          }, h('input', { class: 'input', name: 'w', placeholder: `Bước 2: gõ lại “${m.intention}”`, autocomplete: 'off', 'aria-label': 'Viết lại điều ước', oninput: (e) => e.target.form.parentNode.querySelector('.miss369')?.remove() }),
            h('button', { class: 'btn', type: 'submit' }, `✍️ Ghi lần ${c369[slot] + 1}/${need}`)) : h('p', { class: 'small' }, `✓ Đã đủ ${need} lần của buổi này.`),
        ];
      })() : null),

    h('section', { class: 'card' },
      h('h3', {}, '📜 Scripting — viết như thể đã thành sự thật'),
      h('p', { class: 'muted small' }, 'Tưởng tượng một ngày trong tương lai khi điều bạn mong đã xảy ra. Viết ở thì hiện tại: bạn đang ở đâu, cảm thấy thế nào, ai ở bên cạnh…'),
      h('form', {
        class: 'script-form', onsubmit: async (e) => {
          e.preventDefault(); const v = e.target.elements.s.value.trim(); if (!v) return;
          e.target.reset(); document.activeElement?.blur?.();
          const mm = await mindData(); mm.scripts = [{ id: Date.now(), day: today, text: v }, ...(mm.scripts ?? [])]; await saveMind(mm);
          await logEvent('mindful_done', { practice: 'script', day: today });
          toast('📜 Đã lưu. Đọc lại mỗi khi cần động lực nhé!');
        },
      }, h('textarea', { class: 'input', name: 's', rows: '5', placeholder: 'Hôm nay là ngày 20/12/2027. Mình vừa nhận kết quả IELTS 7.5…', 'aria-label': 'Viết scripting' }),
        h('button', { class: 'btn', type: 'submit' }, 'Lưu bài viết')),
      (m.scripts ?? []).length ? h('ul', { class: 'scripts' }, m.scripts.map((sc) => h('li', { class: sc.real ? 'real' : '' },
        h('div', { class: 'muted small' }, `${Number(sc.day.slice(8))}/${Number(sc.day.slice(5, 7))}/${sc.day.slice(0, 4)}`, sc.real ? ' · ✨ Đã thành hiện thực' : ''),
        h('p', {}, sc.text),
        h('div', { class: 'presets' },
          h('button', { class: 'chip', onclick: async () => { const mm = await mindData(); mm.scripts = mm.scripts.map((x) => (x.id === sc.id ? { ...x, real: !x.real } : x)); await saveMind(mm); if (!sc.real) toast('✨ Chúc mừng bạn!'); } }, sc.real ? '↺ Bỏ đánh dấu' : '✨ Đã thành hiện thực'),
          h('button', { class: 'icon-btn', 'aria-label': 'Xóa bài', onclick: async () => { if (!confirm('Xóa bài viết này?')) return; const mm = await mindData(); mm.scripts = mm.scripts.filter((x) => x.id !== sc.id); await saveMind(mm); } }, '✕'))))) : null));
}
