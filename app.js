/* AI Code Mentor - app.js
   Interface logic for the 4-step journey: Enter code -> Analyze -> Learn -> Practice. */
(function () {
  'use strict';

  const Analyzer = window.AICodeAnalyzer;
  const Practice = window.AICodePractice;
  const $ = id => document.getElementById(id);

  /* ---------- tiny DOM helper ---------- */
  function el(tag, props, ...kids) {
    const n = document.createElement(tag);
    if (props) {
      for (const k in props) {
        const v = props[k];
        if (v == null || v === false) continue;
        if (k === 'class') n.className = v;
        else if (k === 'text') n.textContent = v;
        else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
        else n.setAttribute(k, v === true ? '' : v);
      }
    }
    kids.flat().forEach(c => { if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return n;
  }

  /* ---------- state & saved progress ---------- */
  const STORE_KEY = 'aiCodeMentor.progress.v1';
  const blank = () => ({ analyses: 0, issuesSeen: 0, mistakes: {}, practice: {} });
  function loadProgress() {
    try { const d = JSON.parse(localStorage.getItem(STORE_KEY)); if (d && typeof d === 'object') return Object.assign(blank(), d); } catch (e) { /* ignore */ }
    return blank();
  }
  let progress = loadProgress();
  function saveProgress() { try { localStorage.setItem(STORE_KEY, JSON.stringify(progress)); } catch (e) { /* storage unavailable */ } }

  const state = { step: 1, lang: '', result: null, active: 0, hints: {}, practice: null };

  /* ---------- navigation ---------- */
  function reachable(n) {
    const has = !!(state.result && state.result.issues.length);
    return n === 1 || (n === 2 && !!state.result) || ((n === 3 || n === 4) && has);
  }
  function showStep(n, focus) {
    if (!reachable(n)) return;
    state.step = n;
    $('hero').hidden = n !== 1;
    for (let i = 1; i <= 4; i++) $('step' + i).hidden = i !== n;
    document.querySelectorAll('.step').forEach(b => {
      const i = +b.dataset.step;
      b.disabled = !reachable(i);
      b.classList.toggle('active', i === n);
      b.classList.toggle('done', i < n && reachable(i));
      if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (focus !== false) { const h = document.querySelector('#step' + n + ' h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
  }

  /* ---------- Step 1: editor ---------- */
  const codeEl = $('code'), gutter = $('gutter'), errBox = $('input-error'), langEl = $('language');

  function updateGutter() {
    const n = codeEl.value.split('\n').length;
    let s = ''; for (let i = 1; i <= n; i++) s += i + (i < n ? '\n' : '');
    gutter.textContent = s;
    gutter.scrollTop = codeEl.scrollTop;
  }
  codeEl.addEventListener('input', () => { updateGutter(); hideError(); });
  codeEl.addEventListener('scroll', () => { gutter.scrollTop = codeEl.scrollTop; });

  let tabTrap = true;
  codeEl.addEventListener('keydown', e => {
    if (e.key === 'Escape') { tabTrap = false; return; }
    if (e.key === 'Tab' && tabTrap && !e.shiftKey) {
      e.preventDefault();
      const s = codeEl.selectionStart, en = codeEl.selectionEnd;
      codeEl.value = codeEl.value.slice(0, s) + '    ' + codeEl.value.slice(en);
      codeEl.selectionStart = codeEl.selectionEnd = s + 4;
      updateGutter();
    } else if (e.key !== 'Tab') tabTrap = true;
  });
  langEl.addEventListener('change', hideError);

  function showError(msg, focusEl) {
    errBox.textContent = msg; errBox.hidden = false;
    if (focusEl) focusEl.focus();
  }
  function hideError() { errBox.hidden = true; errBox.textContent = ''; }

  /* returns an error message, or null when the input is fine */
  function validate(lang, code) {
    if (!lang) return { msg: 'Please choose a programming language first.', focus: langEl };
    if (!code.trim()) return { msg: 'Your editor is empty. Paste or type some code, then press Analyze code.', focus: codeEl };
    if (code.length > 20000) return { msg: 'That is a lot of code (over 20,000 characters). Please paste a smaller piece, such as the function you are stuck on.', focus: codeEl };
    const bare = Analyzer.stripped(code, lang);
    if (!bare.trim()) return { msg: 'Your code only contains comments or blank lines. Add some real code to analyze.', focus: codeEl };
    if (!/[=(){}\[\];:<>+\-*\/"']/.test(bare)) return { msg: `This does not look like ${Analyzer.LANGS[lang]} code. Paste code (not plain sentences) or check the language you selected.`, focus: codeEl };
    return null;
  }

  $('analyze-btn').addEventListener('click', () => {
    const lang = langEl.value, code = codeEl.value;
    const bad = validate(lang, code);
    if (bad) { showError(bad.msg, bad.focus); return; }
    hideError();
    let result;
    try { result = Analyzer.analyze(code, lang); }
    catch (e) { showError('Sorry, something went wrong while reading your code, so I cannot give you feedback on it. Please try again or try a smaller piece of code.', codeEl); return; }
    state.lang = lang; state.result = result; state.active = 0; state.hints = {}; state.practice = null;
    progress.analyses++;
    progress.issuesSeen += result.issues.length;
    result.issues.forEach(i => { progress.mistakes[i.cat] = (progress.mistakes[i.cat] || 0) + 1; });
    saveProgress();
    renderResults();
    renderProgress($('progress-side'));
    showStep(2);
  });

  $('clear-btn').addEventListener('click', () => {
    codeEl.value = ''; langEl.value = ''; updateGutter(); hideError(); codeEl.focus();
  });

  /* ---------- Step 2: results ---------- */
  function codeLine(no, text) {
    return el('pre', { class: 'code', 'aria-label': 'Line ' + no + ' of your code' }, el('span', { class: 'ln' }, String(no)), text || ' ');
  }

  function renderResults() {
    const r = state.result, box = $('results'); box.replaceChildren();
    const errs = r.issues.filter(i => i.sev === 'error'), warns = r.issues.filter(i => i.sev !== 'error');

    box.append(
      el('div', { class: 'page-head' },
        el('div', null, el('h2', { id: 'h-step2', tabindex: '-1' }, 'Here is what I found'),
          el('p', null, `${r.langLabel} · ${r.lineCount} ${r.lineCount === 1 ? 'line' : 'lines'} checked`))),
      el('div', { class: 'notice' }, el('strong', null, 'I read your code but did not run it. '),
        'These results come from pattern checks on the text, so "warnings" are things to double-check, not proven bugs.'),
      el('div', { class: 'stats' },
        el('div', { class: 'stat err' }, el('b', null, String(errs.length)), el('span', null, 'Likely errors')),
        el('div', { class: 'stat warn' }, el('b', null, String(warns.length)), el('span', null, 'To double-check')),
        el('div', { class: 'stat' }, el('b', null, String(r.lineCount)), el('span', null, 'Lines checked')))
    );

    if (!r.issues.length) {
      box.append(el('div', { class: 'card empty-state' },
        el('h3', null, 'I could not find a problem'),
        el('p', null, 'None of my checks found evidence of a mistake in this code. That does not prove the code is correct: I cannot run it, and I cannot see logic mistakes where the code runs but gives the wrong answer.'),
        el('p', { class: 'label-sm' }, 'What I checked'),
        el('ul', { class: 'checks' }, r.checks.map(c => el('li', null, c))),
        el('p', { class: 'label-sm' }, 'What to try next'),
        el('ul', { class: 'checks' },
          el('li', null, 'Run your code yourself and read the exact error message, if there is one.'),
          el('li', null, 'Write down what you expected to happen, then what actually happens. The difference points to the bug.'),
          el('li', null, 'Add print statements to check the value of your variables at different points.'))));
    } else {
      const group = (title, list, cls) => {
        if (!list.length) return;
        box.append(el('h3', { class: 'section-title' }, el('span', { class: 'badge ' + cls }, cls === 'error' ? 'Errors' : 'Warnings'), title));
        list.forEach(i => box.append(issueCard(i)));
      };
      group('Likely errors that would stop or break your program', errs, 'error');
      group('Things to double-check', warns, 'warning');
      box.append(el('div', { class: 'card' },
        el('h3', null, 'What I checked'),
        el('ul', { class: 'checks' }, r.checks.map(c => el('li', null, c)))));
    }

    box.append(el('div', { class: 'actions' },
      el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => showStep(1) }, 'Edit my code'),
      r.issues.length ? el('button', { type: 'button', class: 'btn btn-primary', onclick: () => openIssue(0) }, 'Start with the first issue') : null));
  }

  function issueCard(i) {
    const idx = state.result.issues.indexOf(i);
    return el('article', { class: 'card issue ' + i.sev },
      el('div', { class: 'issue-head' },
        el('h3', null, i.title),
        el('span', { class: 'badge ' + i.sev }, i.sev === 'error' ? 'Error' : 'Warning'),
        el('span', { class: 'badge line' }, i.line ? 'Line ' + i.line : 'Location not reported')),
      i.evidence != null ? codeLine(i.line, i.evidence) : null,
      el('p', { class: 'label-sm' }, "What's happening"),
      el('p', null, i.what),
      el('button', { type: 'button', class: 'btn btn-secondary', onclick: () => openIssue(idx) }, 'Help me understand this'));
  }

  function openIssue(idx) {
    state.active = idx;
    renderLearn();
    showStep(3);
  }

  /* ---------- Step 3: learn ---------- */
  function renderLearn() {
    const issues = state.result.issues, i = issues[state.active], box = $('learn'); box.replaceChildren();
    const shown = state.hints[i.id] || 0, total = i.hints.length;
    const labels = ['A gentle nudge', 'The idea behind it', 'Almost there'];

    const hintBox = el('div', { 'aria-live': 'polite' });
    for (let k = 0; k < shown; k++) hintBox.append(el('div', { class: 'hint' }, el('b', null, `Hint ${k + 1} of ${total}: ${labels[k]}`), i.hints[k]));

    box.append(
      el('div', { class: 'crumbs' },
        el('button', { type: 'button', class: 'btn btn-ghost btn-small', onclick: () => showStep(2) }, '← All results'),
        el('span', { class: 'lead' }, `Issue ${state.active + 1} of ${issues.length}`),
        el('div', { class: 'actions', style: 'margin:0' },
          el('button', { type: 'button', class: 'btn btn-ghost btn-small', disabled: state.active === 0, onclick: () => openIssue(state.active - 1) }, 'Previous'),
          el('button', { type: 'button', class: 'btn btn-ghost btn-small', disabled: state.active === issues.length - 1, onclick: () => openIssue(state.active + 1) }, 'Next'))),
      el('div', { class: 'card' },
        el('div', { class: 'issue-head' },
          el('h2', { id: 'h-step3', tabindex: '-1' }, i.title),
          el('span', { class: 'badge cat' }, i.catLabel),
          el('span', { class: 'badge line' }, i.line ? 'Line ' + i.line : 'Location not reported')),
        i.evidence != null ? codeLine(i.line, i.evidence) : null,
        el('p', null, i.what)),
      el('div', { class: 'card think' },
        el('h3', null, 'Think first'),
        el('p', null, i.line ? `Before opening a hint, look at line ${i.line}. What do you expect it to do? What could be different?` : 'Before opening a hint, read the message above. What do you think it is pointing at?'),
        el('p', { class: 'help' }, 'Trying it yourself first is how you get faster at finding bugs.')),
      el('div', { class: 'card' },
        el('h3', null, 'Hints'),
        el('p', { class: 'lead' }, 'Open one hint at a time. Each one gives a little more help, and none of them writes the answer for you.'),
        hintBox,
        shown < total
          ? el('button', { type: 'button', class: 'btn btn-secondary', onclick: () => { state.hints[i.id] = shown + 1; renderLearn(); const h = document.querySelector('#learn .hint:last-of-type'); if (h) h.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, `Show hint ${shown + 1} of ${total}`)
          : el('p', null, el('strong', null, 'That is all the hints. '), 'Now try changing your code yourself, then press "Edit my code" and analyze again.')),
      el('div', { class: 'card' },
        el('h3', null, 'Concept: ' + i.concept.title),
        el('ol', { class: 'concept-list' }, i.concept.points.map(p => el('li', null, p)))),
      el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => showStep(1) }, 'Edit my code'),
        el('button', { type: 'button', class: 'btn btn-primary', onclick: () => startPractice([i.cat]) }, 'Practice this skill'))
    );
  }

  /* ---------- Step 4: practice ---------- */
  function startPractice(cats) {
    const queue = Practice.buildQueue(cats, state.lang);
    state.practice = { cats, queue, i: 0, attempts: 0, status: 'asking', correct: 0, options: null, picked: [] };
    prepareQuestion();
    renderPractice();
    showStep(4);
  }
  function shuffle(a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  function prepareQuestion() {
    const p = state.practice, q = p.queue[p.i];
    if (!q) return;
    p.options = shuffle(q.options.map((text, idx) => ({ text, ok: idx === q.answer })));
    p.attempts = 0; p.status = 'asking'; p.picked = [];
  }
  function record(cat, ok) {
    const rec = progress.practice[cat] || { attempted: 0, correct: 0 };
    rec.attempted++; if (ok) rec.correct++;
    progress.practice[cat] = rec; saveProgress();
  }

  function renderPractice() {
    const p = state.practice, box = $('practice'); box.replaceChildren();
    if (!p) {
      const cats = [...new Set(state.result.issues.map(i => i.cat))];
      startPractice(cats); return;
    }
    const label = [...new Set(p.queue.map(q => Analyzer.CAT_LABELS[q.cat]))].join(', ');

    if (!p.queue.length) {
      box.append(el('div', { class: 'card' }, el('h2', { id: 'h-step4', tabindex: '-1' }, 'Practice'), el('p', null, 'There are no practice questions for this topic yet.'),
        el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => showStep(2) }, 'Back to results')));
      return;
    }

    if (p.i >= p.queue.length) {
      box.append(
        el('div', { class: 'card' },
          el('h2', { id: 'h-step4', tabindex: '-1' }, 'Practice complete'),
          el('p', { class: 'score' }, `${p.correct} / ${p.queue.length}`),
          el('p', null, p.correct === p.queue.length ? 'Great work! You answered every question correctly. Now go back and fix your own code.'
            : 'Good effort. Every mistake here is a chance to learn. Review the concept, try the questions again, or go fix your code.'),
          el('p', { class: 'help' }, 'Topics practiced: ' + label),
          el('div', { class: 'actions' },
            el('button', { type: 'button', class: 'btn btn-primary', onclick: () => startPractice(p.cats) }, 'Practice again'),
            el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => showStep(1) }, 'Edit my code'),
            el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => showStep(2) }, 'Back to results'))),
        el('div', { class: 'card' }, el('h3', null, 'My learning progress'), progressBody()));
      return;
    }

    const q = p.queue[p.i], done = p.status === 'done';
    const opts = el('div', { class: 'options', role: 'group', 'aria-label': 'Answer choices' });
    p.options.forEach((o, idx) => {
      const picked = p.picked.includes(idx);
      const cls = 'option' + (done && o.ok ? ' correct' : '') + (picked && !o.ok ? ' wrong' : '') + (picked && o.ok ? ' correct' : '');
      opts.append(el('button', { type: 'button', class: cls, disabled: done || picked, onclick: () => answer(idx) }, o.text));
    });

    const fb = el('div', { 'aria-live': 'polite' });
    if (p.status === 'retry') fb.append(el('div', { class: 'feedback try' }, el('strong', null, 'Not quite. '), 'Here is a hint: ' + q.hint + ' Try again.'));
    if (done) {
      const ok = p.picked.length && p.options[p.picked[p.picked.length - 1]].ok;
      fb.append(el('div', { class: 'feedback ' + (ok ? 'good' : 'reveal') },
        el('strong', null, ok ? (p.attempts === 1 ? 'Correct! ' : 'Correct on the second try. ') : 'The correct answer is highlighted. '), q.explain));
    }

    box.append(el('div', { class: 'card' },
      el('div', { class: 'q-meta' }, el('span', null, `Question ${p.i + 1} of ${p.queue.length}`), el('span', { class: 'badge cat' }, Analyzer.CAT_LABELS[q.cat])),
      el('h2', { id: 'h-step4', tabindex: '-1' }, q.prompt),
      el('pre', { class: 'code' }, q.code),
      opts, fb,
      el('div', { class: 'actions' },
        !done && p.status === 'asking' ? el('button', { type: 'button', class: 'btn btn-ghost btn-small', onclick: () => { p.status = 'hinted'; renderPractice(); } }, 'Show a hint') : null,
        p.status === 'hinted' ? el('div', { class: 'feedback try', style: 'width:100%' }, 'Hint: ' + q.hint) : null,
        done ? el('button', { type: 'button', class: 'btn btn-primary', onclick: () => { p.i++; prepareQuestion(); renderPractice(); const h = document.querySelector('#practice h2'); if (h) h.focus(); } }, p.i + 1 < p.queue.length ? 'Next question' : 'See my results') : null)),
      el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => showStep(3) }, '← Back to learning')));
  }

  function answer(idx) {
    const p = state.practice, q = p.queue[p.i], o = p.options[idx];
    p.attempts++; p.picked.push(idx);
    if (o.ok) { p.status = 'done'; p.correct++; record(q.cat, true); }
    else if (p.attempts >= 2) { p.status = 'done'; record(q.cat, false); }
    else p.status = 'retry';
    renderPractice();
  }

  /* ---------- progress panel ---------- */
  function progressBody() {
    const box = el('div');
    const cats = Object.keys(Analyzer.CAT_LABELS).filter(c => progress.mistakes[c] || progress.practice[c]);
    if (!progress.analyses) { box.append(el('p', { class: 'help' }, 'Nothing yet. Analyze some code and your mistakes and practice results will show up here.')); return box; }
    const pa = Object.values(progress.practice).reduce((a, r) => ({ t: a.t + r.attempted, c: a.c + r.correct }), { t: 0, c: 0 });
    box.append(el('div', { class: 'totals' },
      el('span', null, el('b', null, String(progress.analyses)), ' analyses'),
      el('span', null, el('b', null, String(progress.issuesSeen)), ' issues spotted'),
      el('span', null, el('b', null, `${pa.c}/${pa.t}`), ' practice correct')));
    cats.forEach(c => {
      const pr = progress.practice[c], pct = pr && pr.attempted ? Math.round(100 * pr.correct / pr.attempted) : 0;
      box.append(el('div', { class: 'prog-row' },
        el('b', null, Analyzer.CAT_LABELS[c]),
        el('div', { class: 'bar', role: 'img', 'aria-label': pct + ' percent of practice answered correctly' }, el('i', { style: 'width:' + pct + '%' })),
        el('span', null, `Seen ${progress.mistakes[c] || 0}× · Practice ${pr ? pr.correct + '/' + pr.attempted : 'not started'}`)));
    });
    box.append(el('button', { type: 'button', class: 'btn btn-ghost btn-small', onclick: () => {
      if (window.confirm('Reset all saved progress?')) { progress = blank(); saveProgress(); renderProgress($('progress-side')); if (state.step === 4) renderPractice(); }
    } }, 'Reset progress'));
    return box;
  }
  function renderProgress(target) { target.replaceChildren(progressBody()); }

  /* ---------- stepper ---------- */
  document.querySelectorAll('.step').forEach(b => b.addEventListener('click', () => {
    const n = +b.dataset.step;
    if (!reachable(n)) return;
    if (n === 3) renderLearn();
    if (n === 4) { if (!state.practice) state.practice = null; renderPractice(); }
    showStep(n);
  }));

  /* ---------- init ---------- */
  updateGutter();
  renderProgress($('progress-side'));
  showStep(1, false);
  window.scrollTo(0, 0);
})();
