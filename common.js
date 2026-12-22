// Shared by the study (index.html) and the researcher dashboard (results.html).
window.XS = (() => {
  const CATS = ['bird', 'boat', 'car', 'dog', 'insect', 'monkey'];
  const LABELS = ['Bird', 'Boat', 'Car', 'Dog', 'Insect', 'Monkey / ape'];
  const CONDS = ['dino', 'gradcam', 'u2net', 'xrai', 'guidedbp', 'random'];
  const COND_NAMES = { dino: 'DINO', gradcam: 'Grad-CAM', u2net: 'U2-Net', xrai: 'XRAI', guidedbp: 'Guided Backprop', random: 'Random (control)', none: 'Unmasked' };

  // Random assignment: within each category the 6 methods are shuffled over the 6 photos, separately for every person.
  // Each photo is equally likely to appear under any method, and each person gets every method once per category (6 photos per method).
  function assignConditions(photos, shuffle) {
    const out = {};
    for (const cat of CATS) { const conds = shuffle([...CONDS]); photos.filter(p => p.cat === cat).forEach((p, i) => { out[p.id] = conds[i % conds.length]; }); }
    return out;
  }

  const COLUMNS = ['study_code', 'version', 'run_id', 'test_run', 'prolific_pid', 'study_id', 'session_id', 'latin_group', 'group_source',
    'started_at', 'finished_at', 'trial_index', 'block', 'photo_id', 'wnid', 'class_name', 'category', 'condition', 'image_file',
    'response', 'response_label', 'correct', 'rt_ms', 'visible_at_response', 'display_ms', 'input', 'too_fast',
    'attention_score', 'fast_share', 'max_same_streak', 'excluded', 'exclusion_reason',
    'difficulty', 'two_sec_enough', 'age_range', 'vision', 'comment',
    'hidden_tab_events', 'display_px', 'window_w', 'window_h', 'screen_w', 'screen_h', 'dpr', 'user_agent'];

  function summarise(run, cfg) {
    const main = run.trials.filter(t => t.block !== 'practice');
    const at = main.filter(t => t.block === 'attention');
    const attn = at.length ? at.filter(t => t.correct).length / at.length : 0;
    const fast = main.length ? main.filter(t => t.rt_ms < cfg.MIN_RT).length / main.length : 0;
    let streak = 0, cur = 0;
    main.forEach((t, i) => { cur = i && t.response === main[i - 1].response ? cur + 1 : 1; streak = Math.max(streak, cur); });
    const reason = run.test_run ? 'test run' : attn < cfg.ATTN_MIN ? 'attention' : fast > cfg.MAX_FAST ? 'too fast' : streak >= cfg.MAX_STREAK ? 'same answer' : '';
    return { attention_score: +attn.toFixed(3), fast_share: +fast.toFixed(3), max_same_streak: streak, excluded: reason ? 1 : 0, exclusion_reason: reason };
  }

  function rowsFromRun(run, cfg) {
    const s = summarise(run, cfg), fb = run.answers || {}, d = run.device || {};
    return run.trials.map((t, i) => ({
      study_code: run.study_code, version: run.version, run_id: run.run_id, test_run: run.test_run ? 1 : 0,
      prolific_pid: run.prolific_pid, study_id: run.study_id, session_id: run.session_id, latin_group: '', group_source: run.group_source,
      started_at: run.started_at, finished_at: run.finished_at, trial_index: i + 1, block: t.block, photo_id: t.photo_id, wnid: t.wnid,
      class_name: t.class_name, category: t.category, condition: t.condition, image_file: t.image_file,
      response: LABELS[t.response], response_label: CATS[t.response], correct: t.correct,
      rt_ms: t.rt_ms, visible_at_response: t.visible, display_ms: t.display_ms, input: t.input, too_fast: t.rt_ms < cfg.MIN_RT ? 1 : 0,
      ...s, difficulty: fb.difficulty, two_sec_enough: fb.enough, age_range: fb.age, vision: fb.vision, comment: fb.comment,
      hidden_tab_events: run.hidden, display_px: run.display_px, window_w: d.window_w, window_h: d.window_h,
      screen_w: d.screen_w, screen_h: d.screen_h, dpr: d.dpr, user_agent: d.ua
    }));
  }

  const csvCell = v => { const s = v == null ? '' : String(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const toCSV = rows => [COLUMNS.join(','), ...rows.map(r => COLUMNS.map(c => csvCell(r[c])).join(','))].join('\n');

  function parseCSV(text) {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    const head = rows.shift() || [];
    return rows.filter(r => r.length > 1).map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
  }

  // Backup codes: XS1.<z|j>.<base64url of the run as JSON, deflate-compressed when the browser can>
  const b64u = b => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
  const pipe = async (b, st) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(st)).arrayBuffer());
  async function encodeRun(run) {
    let b = new TextEncoder().encode(JSON.stringify(run)), m = 'j';
    if (window.CompressionStream) { try { b = await pipe(b, new CompressionStream('deflate-raw')); m = 'z'; } catch (e) {} }
    return 'XS1.' + m + '.' + b64u(b);
  }
  async function decodeRun(code) {
    const mt = /^XS1\.([zj])\.([A-Za-z0-9_-]+)$/.exec(code); if (!mt) throw new Error('not a code');
    let b = unb64u(mt[2]); if (mt[1] === 'z') b = await pipe(b, new DecompressionStream('deflate-raw'));
    const o = JSON.parse(new TextDecoder().decode(b)); if (!o.run_id || !Array.isArray(o.trials)) throw new Error('incomplete'); return o;
  }
  // Finds codes in pasted text even when line breaks or other words got in.
  function findCodes(text) {
    return text.split('XS1.').slice(1).map(p => {
      const toks = p.split(/\s+/).filter(Boolean).map(t => t.replace(/[^A-Za-z0-9_.-]/g, ''));
      return toks.map((_, k) => 'XS1.' + toks.slice(0, toks.length - k).join('')).filter(c => /^XS1\.[zj]\./.test(c));
    }).filter(c => c.length);
  }

  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  return { CATS, LABELS, CONDS, COND_NAMES, assignConditions, COLUMNS, summarise, rowsFromRun, toCSV, parseCSV, encodeRun, decodeRun, findCodes, esc };
})();
