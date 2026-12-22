{
const C = window.STUDY_CONFIG, X = window.XS, $ = id => document.getElementById(id), esc = X.esc;
$('tTitle').textContent = C.STUDY_TITLE; $('tCode').textContent = C.STUDY_CODE;
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const median = a => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (k, n) => n ? 100 * k / n : NaN;
const fP = v => isNaN(v) ? '–' : Math.round(v) + '%';
const fMs = v => isNaN(v) ? '–' : Math.round(v).toLocaleString('en-US') + ' ms';
const NUM = ['correct', 'rt_ms', 'visible_at_response', 'display_ms', 'test_run', 'trial_index', 'difficulty'];

const runs = new Map();            // run_id -> rows
let model = null;                  // 'photo|cond' -> {correct, conf}
let incTest = false;
let oldRuns = new Set();           // runs from earlier versions of the study (different photos and answers), left out

function addRows(rows, src) {
  const by = {};
  for (const r of rows) { if (!r.run_id) continue; if (r.version !== C.VERSION) { oldRuns.add(r.run_id); continue; } NUM.forEach(k => { if (r[k] !== '' && r[k] != null) r[k] = +r[k]; }); (by[r.run_id] ||= []).push(r); }
  let added = 0;
  for (const [id, rs] of Object.entries(by)) { if (!runs.has(id)) added++; runs.set(id, rs.sort((a, b) => a.trial_index - b.trial_index)); }
  return added;
}
async function readFiles(list) {
  let added = 0, files = 0, bad = 0;
  for (const f of list) {
    try {
      if (/\.zip$/i.test(f.name)) {
        const z = await JSZip.loadAsync(f);
        for (const e of Object.values(z.files)) if (!e.dir && /\.csv$/i.test(e.name) && !/__MACOSX/.test(e.name)) { added += addRows(X.parseCSV(await e.async('string'))); files++; }
      } else { added += addRows(X.parseCSV(await f.text())); files++; }
    } catch (e) { bad++; }
  }
  status(`Read ${files} file${files === 1 ? '' : 's'}: ${added} new participant${added === 1 ? '' : 's'}` + (bad ? `, ${bad} unreadable` : '') + '.');
  render();
}
function status(t) { $('loadMsg').textContent = t + ` ${runs.size} participant${runs.size === 1 ? '' : 's'} loaded in total.` + (oldRuns.size ? ` ${oldRuns.size} from an earlier version of the study left out.` : ''); }

function wireDrop(el, input, fn) {
  input.addEventListener('change', () => fn([...input.files]));
  el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('over'); });
  el.addEventListener('dragleave', () => el.classList.remove('over'));
  el.addEventListener('drop', e => { e.preventDefault(); el.classList.remove('over'); fn([...e.dataTransfer.files]); });
}
wireDrop($('drop'), $('files'), readFiles);
function setModel(rows) {
  model = {};
  const byCls = Object.fromEntries(window.STIMULI.test.flatMap(p => [[p.wnid, p.id], [p.cls.toLowerCase(), p.id], [p.id, p.id]]));
  for (const r of rows) {
    const pid = byCls[(r.photo_id || r.wnid || r.class_name || '').toLowerCase()] || byCls[r.wnid] || r.photo_id;
    const cond = (r.condition || '').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^gradcam.*/, 'gradcam').replace(/^dino.*/, 'dino').replace(/^xrai.*/, 'xrai').replace(/^(gbp|guidedb.*)$/, 'guidedbp').replace(/^random.*/, 'random');
    const ok = r.model_correct ?? r.correct;
    if (pid && cond && ok !== undefined && ok !== '') model[pid + '|' + cond] = { correct: +ok, conf: r.model_confidence !== undefined && r.model_confidence !== '' ? +r.model_confidence : NaN };
  }
  return Object.keys(model).length;
}
wireDrop($('dropModel'), $('mfile'), async list => { status(`Loaded ${setModel(X.parseCSV(await list[0].text()))} model verdicts.`); render(); });
$('addCodes').addEventListener('click', async () => {
  let added = 0, bad = 0;
  for (const cands of X.findCodes($('codes').value)) {
    let run = null; for (const c of cands) { try { run = await X.decodeRun(c); break; } catch (e) {} }
    if (run) added += addRows(X.rowsFromRun(run, C)); else bad++;
  }
  $('codes').value = ''; status(`Added ${added} participant${added === 1 ? '' : 's'} from codes` + (bad ? `, ${bad} unreadable` : '') + '.'); render();
});
$('incTest').addEventListener('change', () => { incTest = $('incTest').checked; $('incTest').closest('label').classList.toggle('on', incTest); render(); });

function participant(rows) {
  const main = rows.filter(r => r.block !== 'practice'), at = main.filter(r => r.block === 'attention'), te = main.filter(r => r.block === 'test');
  const attn = at.length ? at.filter(r => r.correct === 1).length / at.length : 0;
  const fast = main.length ? main.filter(r => r.rt_ms < C.MIN_RT).length / main.length : 0;
  let streak = 0, cur = 0; main.forEach((r, i) => { cur = i && r.response === main[i - 1].response ? cur + 1 : 1; streak = Math.max(streak, cur); });
  const off = store.get('xs-off', {})[rows[0].run_id];
  const why = rows[0].test_run === 1 && !incTest ? 'test run' : attn < C.ATTN_MIN ? 'attention' : fast > C.MAX_FAST ? 'too fast' : streak >= C.MAX_STREAK ? 'same answer' : off ? 'removed' : '';
  return { id: rows[0].run_id, rows, te, attn, atN: at.length, fast, streak, why, inc: !why, r0: rows[0] };
}

function kappa(a, b) {
  const n = a.length; if (!n) return NaN;
  const po = a.filter((v, i) => v === b[i]).length / n, pa = a.filter(Boolean).length / n, pb = b.filter(Boolean).length / n;
  const pe = pa * pb + (1 - pa) * (1 - pb); return pe === 1 ? NaN : (po - pe) / (1 - pe);
}
const rank = a => { const s = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]), r = []; for (let i = 0; i < s.length;) { let j = i; while (j + 1 < s.length && s[j + 1][0] === s[i][0]) j++; for (let k = i; k <= j; k++) r[s[k][1]] = (i + j) / 2 + 1; i = j + 1; } return r; };
const pearson = (x, y) => { const n = x.length; if (n < 3) return NaN; const mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n; let sxy = 0, sx = 0, sy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sx += (x[i] - mx) ** 2; sy += (y[i] - my) ** 2; } return sx && sy ? sxy / Math.sqrt(sx * sy) : NaN; };
const meter = v => `<div class="meter"><s><i style="width:${isNaN(v) ? 0 : Math.max(0, Math.min(100, v))}%"></i></s><b>${fP(v)}</b></div>`;
const heat = (k, n) => { const a = pct(k, n); return `<td class="n" style="background:${isNaN(a) ? 'transparent' : `color-mix(in srgb, #0071e3 ${Math.round(a * 0.3)}%, #fff)`}">${fP(a)}<small>n=${n}</small></td>`; };

/* ---------- accuracy graph ---------- */
// 95% confidence interval of the mean over participants (t distribution).
const T95 = [0, 12.71, 4.30, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.20, 2.18, 2.16, 2.14, 2.13, 2.12, 2.11, 2.10, 2.09, 2.09, 2.08, 2.07, 2.07, 2.06, 2.06, 2.06, 2.05, 2.05, 2.05, 2.04];
function meanCI(a) {
  const n = a.length; if (n < 3) return null;
  const m = a.reduce((x, y) => x + y, 0) / n, sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (n - 1)), h = (T95[n - 1] || 1.96 + 2.5 / (n - 1)) * sd / Math.sqrt(n);
  return [Math.max(0, m - h), Math.min(100, m + h)];
}
function drawChart(inc, T) {
  const D = X.CONDS.map(c => {
    const t = T.filter(r => r.condition === c), k = t.filter(r => r.correct === 1).length;
    const each = inc.map(p => p.te.filter(r => r.condition === c)).filter(a => a.length).map(a => pct(a.filter(r => r.correct === 1).length, a.length));
    const ms = model ? window.STIMULI.test.map(p => model[p.id + '|' + c]).filter(Boolean) : [];
    return { name: X.COND_NAMES[c].replace(' (control)', ''), n: t.length, k, people: pct(k, t.length), ci: meanCI(each), pics: ms.length, ai: ms.length ? 100 * ms.reduce((a, m) => a + (isNaN(m.conf) ? m.correct : m.conf), 0) / ms.length : NaN };
  });
  const hasAI = D.some(d => !isNaN(d.ai)), hasCI = D.some(d => d.ci);
  $('chKey').hidden = !hasAI;
  $('chSub').textContent = hasAI ? 'People and AI models, 95% of each photo hidden.' : '95% of each photo hidden.';
  $('chNote').textContent = `Dashed line: what guessing would score with six answers (17%). People: ${inc.length} participant${inc.length === 1 ? '' : 's'}, ${D[0].n} answers per method.` +
    (hasCI ? ' Thin lines: 95% confidence interval across participants.' : ' Confidence intervals appear from 3 participants.') +
    (hasAI ? ' AI models: average over the models and all the test photos. An answer counts as correct when it is in the right category.' : '');
  const W = 1080, H = 380, L = 46, R = 8, top = 22, bot = 40, ph = H - top - bot, gw = (W - L - R) / D.length, bw = 24;
  const y = v => top + ph * (1 - v / 100);
  const bar = (x, v, fill) => { const h = y(0) - y(v), r = Math.min(4, h); return h > 0 ? `<path d="M${x} ${y(0)}V${y(v) + r}q0 ${-r} ${r} ${-r}H${x + bw - r}q${r} 0 ${r} ${r}V${y(0)}Z" style="fill:${fill}"/>` : ''; };
  const label = (x, v, yy) => isNaN(v) ? '' : `<text class="v" x="${x}" y="${yy}" text-anchor="middle">${fP(v)}</text>`;
  $('chart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Accuracy by method. The same numbers are in the tables below.">` +
    [0, 25, 50, 75, 100].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="${v ? '#e8e8ed' : '#86868b'}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join('') +
    D.map((d, i) => {
      const cx = L + gw * (i + .5), x1 = hasAI ? cx - bw - 1 : cx - bw / 2, x2 = cx + 1, mid = x1 + bw / 2;
      const up = d.ci ? Math.min(y(d.ci[1]), y(d.people)) : y(d.people);
      const w = d.ci ? `<path d="M${mid} ${y(d.ci[0])}V${y(d.ci[1])}M${mid - 4} ${y(d.ci[0])}h8M${mid - 4} ${y(d.ci[1])}h8" stroke="#1d1d1f" stroke-width="1.5" fill="none"/>` : '';
      return `<g class="grp" tabindex="0" data-i="${i}" role="img" aria-label="${esc(d.name)}: people ${fP(d.people)}${isNaN(d.ai) ? '' : ', AI models ' + fP(d.ai)}"><rect class="hit" x="${L + gw * i}" y="${top}" width="${gw}" height="${ph}"/>` +
        bar(x1, d.people || 0, 'var(--blue)') + (isNaN(d.ai) ? '' : bar(x2, d.ai, 'var(--ai)')) + w + label(mid - (hasAI ? 5 : 0), d.people, up - 7) + label(x2 + bw / 2 + 5, d.ai, y(d.ai) - 7) +
        `<text class="m" x="${cx}" y="${H - 14}" text-anchor="middle">${esc(d.name)}</text></g>`;
    }).join('') +
    `<line x1="${L}" x2="${W - R}" y1="${y(100 / 6)}" y2="${y(100 / 6)}" stroke="#6e6e73" stroke-dasharray="5 4" pointer-events="none"/></svg><div class="tipbox" hidden></div>`;
  const box = $('chart').querySelector('.tipbox');
  $('chart').querySelectorAll('.grp').forEach(g => {
    const d = D[+g.dataset.i];
    const on = () => {
      box.innerHTML = `<b>${esc(d.name)}</b><br>People: <b>${fP(d.people)}</b> (${d.k} of ${d.n} answers)` + (d.ci ? `<br>95% interval: ${Math.round(d.ci[0])}–${Math.round(d.ci[1])}%` : '') + (isNaN(d.ai) ? '' : `<br>AI models: <b>${fP(d.ai)}</b> (${d.pics} photos)`);
      box.hidden = false;
      const c = $('chart').getBoundingClientRect(), r = g.getBoundingClientRect(), sl = $('chart').scrollLeft;
      box.style.top = '8px'; box.style.left = Math.max(sl, Math.min(sl + c.width - box.offsetWidth, r.left - c.left + sl + r.width / 2 - box.offsetWidth / 2)) + 'px';
    };
    g.addEventListener('pointerenter', on); g.addEventListener('focus', on);
    ['pointerleave', 'blur'].forEach(e => g.addEventListener(e, () => { box.hidden = true; }));
  });
}

function render() {
  if (!runs.size) return;
  $('out').hidden = false;
  const P = [...runs.values()].map(participant).sort((a, b) => String(a.r0.started_at).localeCompare(String(b.r0.started_at)));
  const inc = P.filter(p => p.inc), T = inc.flatMap(p => p.te);
  const acc = pct(T.filter(r => r.correct === 1).length, T.length);
  $('headline').textContent = `${inc.length} of ${P.length} participants included.`;
  $('ovSub').textContent = `${T.length} test answers.`;
  $('kpis').innerHTML = [[inc.length + ' / ' + P.length, 'participants included'], [fP(acc), 'test accuracy, all conditions'], [fMs(median(T.map(r => r.rt_ms))), 'median response time'], [fP(pct(T.filter(r => r.visible_at_response === 1).length, T.length)), 'answered while photo visible']]
    .map(([b, s]) => `<div class="card"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('');
  const ex = P.filter(p => !p.inc);
  $('exNote').textContent = (ex.length ? `Excluded: ${ex.map(p => p.id.slice(0, 6) + ' (' + p.why + ')').join(', ')}. ` : 'No exclusions. ') +
    `Rules: at least ${Math.round(C.ATTN_MIN * 100)}% of attention checks correct; at most ${Math.round(C.MAX_FAST * 100)}% of answers under ${C.MIN_RT} ms; fewer than ${C.MAX_STREAK} identical answers in a row.`;

  drawChart(inc, T);

  // by condition
  const condAcc = {};
  const randRows = T.filter(r => r.condition === 'random'), randAcc = pct(randRows.filter(r => r.correct === 1).length, randRows.length);
  $('tCond').innerHTML = `<thead><tr><th>Condition</th><th class="n">Answers</th><th>Accuracy</th><th class="n">vs random</th><th class="n">Median RT</th></tr></thead><tbody>` +
    X.CONDS.map(c => {
      const t = T.filter(r => r.condition === c), n = t.length, k = t.filter(r => r.correct === 1).length, a = pct(k, n);
      condAcc[c] = a; const d = c === 'random' || isNaN(a) || isNaN(randAcc) ? '' : (a - randAcc >= 0 ? '+' : '') + Math.round(a - randAcc);
      return `<tr class="${c === 'random' ? 'ctl' : ''}"><td>${esc(X.COND_NAMES[c])}</td><td class="n">${n}</td><td>${meter(a)}</td><td class="n">${d}</td><td class="n">${fMs(median(t.map(r => r.rt_ms)))}</td></tr>`;
    }).join('') + '</tbody>';

  // category x condition, photo x condition
  const head = `<thead><tr><th></th>${X.CONDS.map(c => `<th class="n">${esc(X.COND_NAMES[c].replace(' (control)', ''))}</th>`).join('')}<th class="n">All</th></tr></thead>`;
  const row = (label, sel) => `<tr><th>${esc(label)}</th>${X.CONDS.map(c => { const t = T.filter(r => sel(r) && r.condition === c); return heat(t.filter(r => r.correct === 1).length, t.length); }).join('')}${(() => { const t = T.filter(sel); return heat(t.filter(r => r.correct === 1).length, t.length); })()}</tr>`;
  $('tCat').innerHTML = head + '<tbody>' + X.CATS.map(c => row(c[0].toUpperCase() + c.slice(1), r => r.category === c)).join('') + '</tbody>';
  $('tPhoto').innerHTML = head + '<tbody>' + window.STIMULI.test.map(p => row(p.cls.replace(/_/g, ' '), r => r.photo_id === p.id)).join('') + '</tbody>';

  // model comparison
  $('modelBlock').hidden = !model;
  if (model) {
    const stim = [];
    for (const p of window.STIMULI.test) for (const c of X.CONDS) {
      const m = model[p.id + '|' + c]; if (!m) continue;
      const t = T.filter(r => r.photo_id === p.id && r.condition === c); if (!t.length) continue;
      stim.push({ c, human: t.filter(r => r.correct === 1).length / t.length, n: t.length, model: m.correct, conf: m.conf });
    }
    const hRec = stim.map(s => s.human > 0.5 ? 1 : 0), mOk = stim.map(s => s.model ? 1 : 0);
    const agree = pct(hRec.filter((v, i) => v === mOk[i]).length, stim.length);
    const conds = X.CONDS.filter(c => stim.some(s => s.c === c));
    const hA = conds.map(c => { const s = stim.filter(x => x.c === c); return s.reduce((a, x) => a + x.human, 0) / s.length; });
    const mA = conds.map(c => { const s = stim.filter(x => x.c === c); return s.reduce((a, x) => a + x.model, 0) / s.length; });
    const rho = pearson(rank(hA), rank(mA));
    const withConf = stim.filter(s => !isNaN(s.conf)), r = pearson(withConf.map(s => s.conf), withConf.map(s => s.human));
    $('mKpis').innerHTML = [[fP(agree), `agreement on ${stim.length} stimuli`], [isNaN(kappa(hRec, mOk)) ? '–' : kappa(hRec, mOk).toFixed(2), 'Cohen\'s κ'], [isNaN(rho) ? '–' : rho.toFixed(2), 'ρ, method rankings'], [isNaN(r) ? '–' : r.toFixed(2), 'r, model confidence vs human accuracy']]
      .map(([b, s]) => `<div class="card"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('');
    $('tModel').innerHTML = `<thead><tr><th>Condition</th><th class="n">Stimuli</th><th>Model accuracy</th><th>Human accuracy</th><th class="n">Agreement</th></tr></thead><tbody>` +
      conds.map((c, i) => { const s = stim.filter(x => x.c === c), ag = pct(s.filter(x => (x.human > 0.5 ? 1 : 0) === (x.model ? 1 : 0)).length, s.length); return `<tr class="${c === 'random' ? 'ctl' : ''}"><td>${esc(X.COND_NAMES[c])}</td><td class="n">${s.length}</td><td>${meter(100 * mA[i])}</td><td>${meter(100 * hA[i])}</td><td class="n">${fP(ag)}</td></tr>`; }).join('') + '</tbody>';
  }

  // feedback
  const F = inc.map(p => p.r0).filter(r => r.difficulty);
  const cnt = (k, v) => F.filter(r => String(r[k]) === String(v)).length;
  const coms = P.filter(p => p.r0.comment);
  $('fb').innerHTML = `<div class="cards c3"><div class="card"><h3>Difficulty</h3><p>Mean ${F.length ? (F.reduce((a, r) => a + r.difficulty, 0) / F.length).toFixed(1) : '–'} of 5 · ${[1, 2, 3, 4, 5].map(v => v + ': ' + cnt('difficulty', v)).join(' · ')}</p></div>
    <div class="card"><h3>Were 2 s enough?</h3><p>Yes ${cnt('two_sec_enough', 'yes')} · Mostly ${cnt('two_sec_enough', 'mostly')} · No ${cnt('two_sec_enough', 'no')}</p></div>
    <div class="card"><h3>Comments</h3><p>${coms.length} written</p></div></div>` +
    (coms.length ? '<ul style="margin-top:16px">' + coms.map(p => `<li style="margin-bottom:8px">${esc(p.r0.comment)} <span class="small muted">(${esc(p.id.slice(0, 6))}${p.inc ? '' : ', excluded'})</span></li>`).join('') + '</ul>' : '');

  // participants
  $('pSub').textContent = `${P.length} loaded.`;
  const offs = store.get('xs-off', {});
  $('tPpl').innerHTML = `<thead><tr><th>Reference</th><th>Started</th><th class="n">Attention</th><th class="n">Test acc.</th><th class="n">Median RT</th><th class="n">Too fast</th><th class="n">Max same</th><th class="n">Minutes</th><th>Status</th><th></th></tr></thead><tbody>` +
    P.map(p => { const mins = p.r0.finished_at && p.r0.started_at ? ((Date.parse(p.r0.finished_at) - Date.parse(p.r0.started_at)) / 60000).toFixed(1) : '–';
      return `<tr><td>${esc(p.id)}${p.r0.test_run === 1 ? ' <span class="tag">test</span>' : ''}${p.r0.prolific_pid ? ' <span class="tag">Prolific</span>' : ''}</td><td class="nw">${esc(String(p.r0.started_at).slice(0, 16).replace("T", " "))}</td>
      <td class="n">${Math.round(p.attn * p.atN)}/${p.atN}</td><td class="n">${fP(pct(p.te.filter(r => r.correct === 1).length, p.te.length))}</td><td class="n">${fMs(median(p.te.map(r => r.rt_ms)))}</td>
      <td class="n">${fP(100 * p.fast)}</td><td class="n">${p.streak}</td><td class="n">${mins}</td><td>${p.inc ? '<span class="tag ok">included</span>' : `<span class="tag x">${esc(p.why)}</span>`}</td>
      <td><button class="smallbtn" data-off="${esc(p.id)}">${offs[p.id] ? 'Restore' : 'Remove'}</button></td></tr>`; }).join('') + '</tbody>';
}
$('tPpl').addEventListener('click', e => { const b = e.target.closest('[data-off]'); if (!b) return; const o = store.get('xs-off', {}); if (o[b.dataset.off]) delete o[b.dataset.off]; else o[b.dataset.off] = 1; store.set('xs-off', o); render(); });

function exportCSV() {
  const P = [...runs.values()].map(participant);
  const cols = [...X.COLUMNS, 'included_dashboard', 'exclusion_dashboard', ...(model ? ['model_correct', 'model_confidence'] : [])];
  const cell = v => { const s = v == null ? '' : String(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const lines = [cols.join(',')];
  for (const p of P) for (const r of p.rows) {
    const m = model ? model[r.photo_id + '|' + r.condition] : null;
    lines.push(cols.map(c => cell(c === 'included_dashboard' ? (p.inc ? 1 : 0) : c === 'exclusion_dashboard' ? p.why : c === 'model_correct' ? (m ? m.correct : '') : c === 'model_confidence' ? (m && !isNaN(m.conf) ? m.conf : '') : r[c])).join(','));
  }
  return lines.join('\n');
}
$('dlCsv').addEventListener('click', () => {
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportCSV()], { type: 'text/csv' })); a.download = `${C.STUDY_CODE}_trials_${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click(); a.remove(); $('exMsg').textContent = 'Downloaded.'; }
  catch (e) { $('exMsg').textContent = 'Download blocked here; use Copy CSV.'; }
});
$('cpCsv').addEventListener('click', async () => {
  const t = exportCSV();
  try { await navigator.clipboard.writeText(t); $('exMsg').textContent = 'Copied.'; $('csvBox').hidden = true; }
  catch (e) { $('csvBox').value = t; $('csvBox').hidden = false; $('csvBox').select(); $('exMsg').textContent = 'Clipboard blocked: press Ctrl+C (⌘C).'; }
});
/* ---------- automatic loading: needs the secret link from results-access.sql ---------- */
const readKey = () => new URLSearchParams(location.hash.slice(1)).get('key');
let key = readKey() || store.get('xs-key', '');
async function loadLive() {
  if (!key) { $('liveMsg').textContent = 'Not connected in this browser. Open your private results link once and this page will load the answers by itself.'; $('refresh').hidden = true; $('manual').open = true; return; }
  $('refresh').hidden = false; $('refresh').disabled = true; $('liveMsg').textContent = 'Loading answers…';
  try {
    const r = await fetch(C.SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/rpc/study_results', { method: 'POST', headers: { apikey: C.SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ access_key: key }) });
    if (!r.ok) throw new Error(r.status === 404 ? 'the one-time setup in Supabase has not been run yet' : 'the database answered with error ' + r.status);
    const d = await r.json();
    if (!d) { key = ''; store.set('xs-key', ''); $('refresh').hidden = true; $('liveMsg').textContent = 'This results link is no longer valid. Open the newest one.'; return; }
    store.set('xs-key', key);
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    addRows(d.trials); if (d.model.length) setModel(d.model);
    status(''); render();
    $('liveMsg').textContent = `Up to date as of ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.` + (runs.size ? '' : ' No answers yet.');
  } catch (e) { $('liveMsg').textContent = `Couldn't load the answers: ${e instanceof TypeError ? 'the database is not reachable. It may be paused in Supabase' : e.message}.`; }
  finally { $('refresh').disabled = false; }
}
$('refresh').addEventListener('click', loadLive);
addEventListener('hashchange', () => { const k = readKey(); if (k) { key = k; loadLive(); } });
loadLive();
window.__dash = { runs, render };
}
