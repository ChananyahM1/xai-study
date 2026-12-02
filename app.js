{
const C = window.STUDY_CONFIG, S = window.STIMULI, X = window.XS;
const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const randInt = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const k = randInt(i + 1); [a[i], a[k]] = [a[k], a[i]]; } return a; };
const store = { set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

/* ---------- configuration text ---------- */
const storageOn = { datapipe: !!C.DATAPIPE_ID, sheets: !!C.SHEETS_URL, supabase: !!(C.SUPABASE_URL && C.SUPABASE_KEY) }[C.STORAGE] || false;
const storageText = { datapipe: 'Responses are stored in a private project on the Open Science Framework (OSF).', sheets: 'Responses are stored in a private, access-controlled spreadsheet.', supabase: 'Responses are stored in a private, access-controlled research database.' }[C.STORAGE] || 'Responses are stored securely by the research team.';
const fills = {
  STUDY_TITLE: C.STUDY_TITLE, STUDY_CODE: C.STUDY_CODE, VERSION: C.VERSION, ESTIMATED_MINUTES: C.ESTIMATED_MINUTES,
  INSTITUTION_OR: C.INSTITUTION || 'Research study', RESEARCHERS_OR: C.RESEARCHERS || 'Listed by the researcher who shared this link',
  ETHICS_OR: C.ETHICS_REF || 'pending', STORAGE_TEXT: storageText,
  ABOUT: (C.RESEARCHERS ? C.RESEARCHERS : 'A university research team') + (C.INSTITUTION ? ', ' + C.INSTITUTION : '') + '. This study is part of research on how people and computer vision systems recognise objects.',
  CONTACT_TEXT: C.CONTACT_EMAIL ? 'Questions or concerns: ' + C.CONTACT_EMAIL + (C.RESEARCHERS ? ' (' + C.RESEARCHERS + ').' : '.') : 'Questions or concerns: please contact the researcher who shared this link with you.',
  CONTACT_SHORT: C.CONTACT_EMAIL ? 'Contact: ' + C.CONTACT_EMAIL : ''
};
document.querySelectorAll('[data-cfg]').forEach(el => { const v = fills[el.dataset.cfg]; if (v != null) el.textContent = v; });
document.title = C.STUDY_TITLE;

/* ---------- run record ---------- */
const qs = new URLSearchParams(location.search);
const rid = () => { const a = new Uint8Array(8); crypto.getRandomValues(a); return [...a].map(b => b.toString(36).padStart(2, '0')).join('').slice(0, 12).toUpperCase(); };
const R = {
  study_code: C.STUDY_CODE, version: C.VERSION, run_id: rid(),
  test_run: qs.has('test') || location.hash === '#test',
  prolific_pid: qs.get('PROLIFIC_PID') || '', study_id: qs.get('STUDY_ID') || '', session_id: qs.get('SESSION_ID') || '',
  group: randInt(X.CONDS.length), group_source: 'random', started_at: null, finished_at: null,
  device: { window_w: innerWidth, window_h: innerHeight, screen_w: screen.width, screen_h: screen.height, dpr: Math.round(devicePixelRatio * 100) / 100, ua: navigator.userAgent.slice(0, 200) },
  hidden: 0, display_px: 0, trials: [], answers: {}
};
const fromProlific = !!R.prolific_pid;
const completionURL = C.PROLIFIC_COMPLETION_CODE ? 'https://app.prolific.com/submissions/complete?cc=' + encodeURIComponent(C.PROLIFIC_COMPLETION_CODE) : '';

/* ---------- screens and keys ---------- */
const screens = ['s-welcome', 's-consent', 's-setup', 's-instr', 's-ready', 's-trial', 's-q', 's-done', 's-declined'];
let phase = 'welcome';
const show = id => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); for (const s of screens) $(s).hidden = s !== id; $('topbar').hidden = id === 's-trial'; document.querySelector('footer').hidden = id === 's-trial'; window.scrollTo(0, 0); };
let onResp = null, onKey5 = null;
document.addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = /^(Digit|Numpad)([1-6])$/.exec(e.code);
  if (k && onResp) { e.preventDefault(); onResp(+k[2] - 1, 'key'); return; }
  if (k && k[2] === '5' && onKey5) { onKey5(); return; }
  if ((e.code === 'Space' || e.code === 'Enter') && !e.target.closest('textarea,input,button,a,label')) {
    const go = { instr: 'goPractice', ready: 'goMain', fb: 'fbGo' }[phase];
    if (go) { e.preventDefault(); $(go).click(); }
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && ['trial', 'fb', 'warn'].includes(phase)) R.hidden++; });
const answerCards = (el, live) => {
  el.innerHTML = X.LABELS.map((l, i) => `<${live ? 'button type="button"' : 'div'} class="opt" data-i="${i}"><span class="t">${l}</span><span class="s">${i + 1}</span></${live ? 'button' : 'div'}>`).join('');
};
answerCards($('keymap'), false); answerCards($('answers'), true);
$('answers').addEventListener('click', e => { const b = e.target.closest('.opt'); if (b && onResp) onResp(+b.dataset.i, 'click'); });

// selectable cards: radio groups and checkboxes share one look
function bindOpt(label) {
  const input = label.querySelector('input');
  const sync = () => { document.querySelectorAll(`input[name="${input.name}"]`).forEach(i => { if (i.name) i.closest('label').classList.toggle('on', i.checked); }); label.classList.toggle('on', input.checked); };
  input.addEventListener('change', sync);
}
document.querySelectorAll('label.opt').forEach(bindOpt);

/* ---------- preload ---------- */
const imgs = {};
const testList = S.test.map(p => ({ p, files: X.CONDS.map(c => `stim/${p.id}/${c}.png`) }));
const allFiles = [...S.practice.map(p => `stim/practice/${p.id}.png`), ...S.attention.map(p => `stim/attention/${p.id}.png`), ...S.examples.map(p => `stim/practice/example_${p.id}.png`)];
const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => { imgs[src] = im; res(); }); im.onerror = () => rej(src); im.src = src; });
// Load what everyone needs first, then only this person's 20 test images once their group is known.
const baseLoaded = Promise.all(allFiles.map(loadImg));
baseLoaded.then(() => { $('ex1').src = `stim/practice/example_${S.examples[0].id}.png`; $('ex2').src = `stim/practice/example_${S.examples[1].id}.png`; $('loadMsg').textContent = ''; })
  .catch(src => { $('loadMsg').textContent = 'An image failed to load (' + src + '). Please reload the page.'; $('goConsent').disabled = true; });

/* ---------- condition assignment (balanced rotation through the database when available) ---------- */
const sbHeaders = () => { const h = { apikey: C.SUPABASE_KEY, 'Content-Type': 'application/json' }; if (!/^sb_/.test(C.SUPABASE_KEY)) h.Authorization = 'Bearer ' + C.SUPABASE_KEY; return h; };
const sbBase = () => C.SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/';
async function assignGroup() {
  if (!C.BALANCED_GROUPS || !storageOn || !['supabase', 'datapipe'].includes(C.STORAGE)) return;
  try {
    const req = C.STORAGE === 'supabase'
      ? fetch(sbBase() + 'rpc/next_group', { method: 'POST', headers: sbHeaders(), body: '{}' })
      : fetch('https://pipe.jspsych.org/api/condition/', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: '*/*' }, body: JSON.stringify({ experimentID: C.DATAPIPE_ID }) });
    const r = await Promise.race([req, wait(4000).then(() => null)]);
    if (!r || !r.ok) return;
    const t = await r.text(), m = /-?\d+/.exec(t);
    if (m) { R.group = ((+m[0] % X.CONDS.length) + X.CONDS.length) % X.CONDS.length; R.group_source = C.STORAGE; }
  } catch (e) {}
}

/* ---------- flow ---------- */
$('goConsent').addEventListener('click', () => { phase = 'consent'; show('s-consent'); });
const consentOK = () => $('cAge').checked && $('cRead').checked && $('cAgree').checked;
['cAge', 'cRead', 'cAgree'].forEach(id => $(id).addEventListener('change', () => { $('goSetup').disabled = !consentOK(); }));
$('decline').addEventListener('click', () => { $('declineProlific').hidden = !fromProlific; phase = 'declined'; show('s-declined'); });
let groupP = null;
$('goSetup').addEventListener('click', () => { R.started_at = new Date().toISOString(); groupP = assignGroup(); phase = 'setup'; show('s-setup'); checkScreen(); });

let keyOK = false;
function checkScreen() {
  const touch = matchMedia('(pointer:coarse)').matches && !matchMedia('(pointer:fine)').matches;
  const big = innerWidth >= C.MIN_WIDTH && innerHeight >= C.MIN_HEIGHT;
  const ok = big && (!touch || C.ALLOW_TOUCH);
  $('scrMsg').textContent = `Your window is ${innerWidth} × ${innerHeight} pixels.`;
  $('scrState').textContent = ok ? '✓ Looks good' : touch && !C.ALLOW_TOUCH ? '✗ Please use a computer with a keyboard' : `✗ Please enlarge the window (at least ${C.MIN_WIDTH} × ${C.MIN_HEIGHT})`;
  $('scrState').className = 'state ' + (ok ? 'ok' : 'no');
  return ok;
}
addEventListener('resize', () => { if (phase === 'setup') { checkScreen(); setupReady(); } });
const setupReady = () => { $('goInstr').disabled = !(checkScreen() && keyOK && $('cQuiet').checked); };
onKey5 = () => { if (phase !== 'setup') return; keyOK = true; $('keyState').textContent = '✓ Keyboard works'; $('keyState').className = 'state ok'; setupReady(); };
$('cQuiet').addEventListener('change', setupReady);
$('goInstr').addEventListener('click', async () => {
  onKey5 = null; await groupP;
  R.display_px = innerHeight >= 800 && innerWidth >= 720 ? 448 : 336;   // 2x or 1.5x the 224-px images, fixed per person
  const st = $('stage'); st.style.width = st.style.height = R.display_px + 'px'; st.classList.toggle('px', R.display_px === 448);
  Promise.all(testList.map(t => loadImg(`stim/${t.p.id}/${X.condFor(t.p, R.group)}.png`))).catch(() => {});
  phase = 'instr'; show('s-instr');
});
$('goPractice').addEventListener('click', () => runBlock('practice'));
$('goMain').addEventListener('click', () => runBlock('main'));

function trialList(kind) {
  if (kind === 'practice') return S.practice.map(p => ({ block: 'practice', photo_id: p.id, wnid: p.wnid, class_name: p.cls, category: p.cat, condition: p.cond, image_file: `stim/practice/${p.id}.png` }));
  let list;
  do {
    list = shuffle([
      ...S.test.map(p => { const c = X.condFor(p, R.group); return { block: 'test', photo_id: p.id, wnid: p.wnid, class_name: p.cls, category: p.cat, condition: c, image_file: `stim/${p.id}/${c}.png` }; }),
      ...S.attention.map(p => ({ block: 'attention', photo_id: p.id, wnid: p.wnid, class_name: p.cls, category: p.cat, condition: 'none', image_file: `stim/attention/${p.id}.png` }))
    ]);
  } while (list[0].block === 'attention' || list.some((t, i) => i && t.block === 'attention' && list[i - 1].block === 'attention'));
  return list;
}

async function runBlock(kind) {
  const list = trialList(kind);
  phase = 'trial'; show('s-trial'); $('fb').hidden = true;
  await Promise.all(list.map(t => imgs[t.image_file] ? null : loadImg(t.image_file)));
  for (let i = 0; i < list.length; i++) {
    $('progT').textContent = (kind === 'practice' ? 'Practice ' : 'Photo ') + (i + 1) + ' of ' + list.length;
    $('barI').style.width = (100 * i / list.length) + '%';
    const t = list[i], r = await trial(t);
    R.trials.push({ ...t, response: r.response, correct: r.response < 5 && X.CATS[r.response] === t.category ? 1 : 0, rt_ms: r.rt, visible: r.vis, display_ms: r.dur, input: r.input });
    if (kind === 'practice') await feedback(t, r.response);
    else if (r.rt < C.MIN_RT) await tooFast();
    await wait(C.ITI_MS);
  }
  if (kind === 'practice') { phase = 'ready'; show('s-ready'); }
  else { R.finished_at = new Date().toISOString(); buildQuestions(); phase = 'q'; show('s-q'); }
}

async function trial(t) {
  phase = 'trial';
  const stage = $('stage'), img = $('stim'), ans = $('answers');
  stage.classList.remove('on'); $('blank').hidden = true; $('fix').hidden = false;
  ans.classList.add('off'); for (const b of ans.children) b.classList.remove('on');
  img.src = t.image_file;
  await Promise.all([wait(C.FIX_MS), img.decode ? img.decode().catch(() => {}) : null]);
  let visible = true, offset = null;
  const onset = await new Promise(res => requestAnimationFrame(() => { $('fix').hidden = true; stage.classList.add('on'); ans.classList.remove('off'); res(performance.now()); }));
  const hide = () => { if (!visible) return; visible = false; offset = performance.now(); stage.classList.remove('on'); $('blank').hidden = false; };
  const timer = setTimeout(() => requestAnimationFrame(hide), C.STIM_MS);
  const r = await new Promise(res => { onResp = (i, input) => { onResp = null; res({ i, input, at: performance.now() }); }; });
  const vis = visible ? 1 : 0;
  clearTimeout(timer); hide();
  ans.classList.add('off'); ans.children[r.i].classList.add('on');
  return { response: r.i, rt: Math.round(r.at - onset), vis, dur: Math.round(offset - onset), input: r.input };
}

function feedback(t, resp) {
  phase = 'fb';
  const name = t.category, ok = resp < 5 && X.CATS[resp] === t.category;
  $('fbT').innerHTML = ok ? `<span class="good">Correct.</span> It's a ${name}.`
    : resp === 5 ? `It was a <b>${name}</b>. When you have any idea, a best guess is better than "Can't tell".`
    : `<span class="warn">Not quite.</span> It was a <b>${name}</b> (key ${X.CATS.indexOf(name) + 1}).`;
  $('fbGo').hidden = false; $('fb').hidden = false;
  return new Promise(res => { $('fbGo').onclick = () => { $('fbGo').onclick = null; $('fb').hidden = true; res(); }; });
}
async function tooFast() {
  phase = 'warn';
  $('fbT').innerHTML = '<span class="warn">Too fast.</span> Please look at each photo before answering.';
  $('fbGo').hidden = true; $('fb').hidden = false;
  await wait(C.WARN_MS);
  $('fb').hidden = true; $('fbGo').hidden = false;
}

/* ---------- questions ---------- */
const Q = {
  difficulty: [1, 2, 3, 4, 5].map(v => [v, String(v), ['Very easy', '', 'Moderate', '', 'Very hard'][v - 1]]),
  enough: [['yes', 'Yes', 'Plenty of time'], ['mostly', 'Mostly', 'Sometimes too short'], ['no', 'No', 'Usually too short']],
  age: [['18-24', '18–24'], ['25-34', '25–34'], ['35-44', '35–44'], ['45+', '45+'], ['na', 'Prefer not to say']],
  vision: [['normal', 'Normal', 'or corrected with glasses or lenses'], ['impaired', 'Impaired', 'not fully corrected'], ['na', 'Prefer not to say']]
};
function buildQuestions() {
  document.querySelectorAll('[data-q]').forEach(box => {
    const q = box.dataset.q;
    box.innerHTML = Q[q].map(([v, t, s], i) => `<label class="opt"><input type="radio" name="${q}" id="${q}-${i}" value="${v}"><span class="t">${t}</span>${s ? `<span class="s">${s}</span>` : ''}</label>`).join('');
    box.querySelectorAll('label.opt').forEach(bindOpt);
  });
}
$('qForm').addEventListener('submit', e => {
  e.preventDefault();
  const val = n => { const i = document.querySelector(`input[name="${n}"]:checked`); return i ? i.value : ''; };
  if (!val('difficulty') || !val('enough')) { $('qErr').hidden = false; return; }
  R.answers = { difficulty: +val('difficulty'), enough: val('enough'), age: val('age'), vision: val('vision'), comment: $('qCom').value.trim().slice(0, 1000) };
  $('qGo').disabled = true; submit();
});

/* ---------- saving ---------- */
async function send(rows, csv) {
  const filename = `${C.STUDY_CODE}_${R.prolific_pid || R.run_id}_${Date.now()}.csv`;
  if (C.STORAGE === 'datapipe') {
    const r = await fetch('https://pipe.jspsych.org/api/data/', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: '*/*' }, body: JSON.stringify({ experimentID: C.DATAPIPE_ID, filename, data: csv }) });
    if (!r.ok) throw new Error('DataPipe ' + r.status);
  } else if (C.STORAGE === 'sheets') {
    // Apps Script web apps don't return readable responses to other sites, so a completed request counts as sent.
    await fetch(C.SHEETS_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ filename, columns: X.COLUMNS, rows: rows.map(r => X.COLUMNS.map(c => r[c] ?? '')) }) });
  } else if (C.STORAGE === 'supabase') {
    // Empty values become NULL so numeric columns accept them.
    const clean = rows.map(r => Object.fromEntries(X.COLUMNS.map(c => [c, r[c] === '' || r[c] === undefined ? null : r[c]])));
    const r = await fetch(sbBase() + C.SUPABASE_TABLE, { method: 'POST', headers: { ...sbHeaders(), Prefer: 'return=minimal' }, body: JSON.stringify(clean) });
    if (!r.ok) throw new Error('Supabase ' + r.status + ' ' + (await r.text()).slice(0, 200));
  } else throw new Error('no storage configured');
}
async function submit() {
  phase = 'done'; show('s-done'); $('saving').hidden = false; $('saved').hidden = true; $('failed').hidden = true;
  const rows = X.rowsFromRun(R, C), csv = X.toCSV(rows);
  store.set('xs-last-run', R);
  let ok = false;
  if (storageOn) {
    for (const delay of [0, 1500, 4000]) {
      await wait(delay);
      try { await send(rows, csv); ok = true; break; } catch (e) { console.warn('save failed', e); }
    }
  }
  if (ok) {
    $('saving').hidden = true; $('saved').hidden = false; $('refNo').textContent = R.run_id;
    if (fromProlific && completionURL) {
      $('prolificCard').hidden = false; $('closeCard').hidden = true; $('prolificBtn').href = completionURL;
      setTimeout(() => { location.href = completionURL; }, 3000);
    }
  } else {
    $('codeT').value = await X.encodeRun(R);
    $('failWho').textContent = fromProlific ? ' through Prolific\'s message system' : C.CONTACT_EMAIL ? ' at ' + C.CONTACT_EMAIL : ' who shared this link';
    if (fromProlific && completionURL) { $('failProlific').hidden = false; $('prolificBtn2').href = completionURL; }
    $('saving').hidden = true; $('failed').hidden = false;
  }
}
$('retry').addEventListener('click', () => submit());
$('copyCode').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('codeT').value); $('copyMsg').textContent = 'Copied.'; }
  catch (e) { $('codeT').select(); $('copyMsg').textContent = 'Press Ctrl+C (or ⌘C) to copy the selected code.'; }
});

if (!storageOn) console.info('[study] No storage configured: participants will be shown a backup code. Set STORAGE and its ID in config.js.');
window.__study = { R, C, trialList };
}
