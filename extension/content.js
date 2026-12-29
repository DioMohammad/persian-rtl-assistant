(() => {
  'use strict';
  // Prefer stable role attributes; fall back to prose inside conversation turns.
  const ROLE = '[data-message-author-role="assistant"], [data-message-author-role="user"], [data-message-id]';
  const TURN = '[data-testid^="conversation-turn"], [data-turn-id], article[data-turn]';
  const PROSE = '.markdown, [data-testid="user-message"], .whitespace-pre-wrap, [data-testid*="message-content"]';
  const MAIN = 'main, [role="main"], #thread';
  const TABLE = 'table,[role="table"],[role="grid"]';
  const ROW = 'tr,[role="row"]';
  const CELL = 'td,th,[role="cell"],[role="gridcell"],[role="columnheader"],[role="rowheader"]';
  const HEADER = 'thead th,th[scope="col"],th[scope="colgroup"],[role="columnheader"]';
  const SEMANTIC = `p,h1,h2,h3,h4,h5,h6,li,blockquote,ul,ol,${TABLE},${CELL},dt,dd,figcaption`;
  const NO_NUMBERS = 'a, [role="link"], [data-pcrtl-no-numbers]';
  const INLINE = 'div,section,span,strong,b,em,i,a,small,u,s,del,ins,mark,sub,sup';
  const EXTRA_BLOCK = 'div,span,section,[dir="auto"],[dir="rtl"],[dir="ltr"]';
  const FALLBACK = `${SEMANTIC},${EXTRA_BLOCK}`;
  const PROMPT = '#prompt-textarea, textarea[data-testid="prompt-textarea"], [contenteditable="true"][data-testid="prompt-textarea"]';
  // The live transcript represents inline code as a span with this semantic
  // attribute, rather than a <code> element. Both must stay native.
  const EXCLUDE = 'bdi, bdo, pre, code, [data-markdown-copy="inline-code"], kbd, samp, .katex, .katex-display, math, mjx-container, [data-math], svg, canvas, button, input, select, textarea, [role="button"], [role="menu"], [role="toolbar"], [role="dialog"], nav, aside, [role="navigation"], [role="menuitem"], [role="tab"], [role="tablist"], [role="tooltip"], [data-testid*="citation"], [data-citation], [contenteditable="true"], script, style, iframe, [hidden], [aria-hidden="true"]';
  const BLOCKS = `${FALLBACK},summary,${INLINE}`;
  const ANY_BLOCK = 'p,h1,h2,h3,h4,h5,h6,li,blockquote,ul,ol,table,td,th,dt,dd,figcaption,summary,div,section,article,pre,footer,header,nav,form';
  // Typography is independent of the conversation's direction rules.
  const FONT_ROOT = 'data-pcrtl-ui-font';
  const FONT_KEEP = 'data-pcrtl-font-keep';
  const FONT_VAR = '--pcrtl-original-font';
  const FONT_PROTECT = `pre,code,[data-markdown-copy="inline-code"],kbd,samp,tt,.katex,.katex-display,math,mjx-container,[data-math],.MathJax,.MathJax_Display,.monaco-editor,.cm-editor,.CodeMirror,svg,canvas,iframe,[role="img"],[data-icon],.fa,.fas,.far,.fab,[class^="fa-"],[class*=" fa-"],[class*="material-icons"],[class*="material-symbols"],[class*="icon-font"]`;
  const ATTRS = ['data-pcrtl-font', 'data-pcrtl-text', 'data-pcrtl-flow', 'data-pcrtl-inline', 'data-pcrtl-prompt', 'data-pcrtl-scope', 'data-pcrtl-table', 'data-pcrtl-cell', 'data-pcrtl-row'];
  const MARKED = ATTRS.map(a => `[${a}]`).join(',');
  let settings = PCRTL_DEFAULTS;
  let frame = 0;
  let ready = false;
  const dirty = new Set();
  const dirtyPrompts = new Set();
  const activeRoots = new Set();
  const activePrompts = new Set();
  const numberChanges = new Map();
  const savedFontVars = new Map();
  let fontsDirty = true;
  let fontsRecapture = false;

  function setAttr(el, name, value) {
    if (value) {
      if (el.getAttribute(name) !== value) el.setAttribute(name, value);
    } else if (el.hasAttribute(name)) el.removeAttribute(name);
  }
  function clearFont(el) {
    el.removeAttribute(FONT_KEEP);
    const saved = savedFontVars.get(el);
    if (saved) {
      if (saved.value) el.style.setProperty(FONT_VAR, saved.value, saved.priority);
      else el.style.removeProperty(FONT_VAR);
      if (!saved.hadStyle && !el.getAttribute('style')) el.removeAttribute('style');
      savedFontVars.delete(el);
    }
  }
  function clearMarks(el) { for (const attr of ATTRS) el.removeAttribute(attr); }
  function disableSiteFonts() {
    document.documentElement?.removeAttribute(FONT_ROOT);
    for (const el of [...savedFontVars.keys()]) clearFont(el);
    // Remove a stale marker if an older temporary add-on was reloaded.
    document.querySelectorAll(`[${FONT_KEEP}]`).forEach(el => el.removeAttribute(FONT_KEEP));
    fontsDirty = true;
    fontsRecapture = false;
  }
  // Apply the font pair to the whole page, not just marked paragraphs.
  // Read original fonts with the global rule disabled before preserving
  // protected subtree roots. No font overrides enter code/math/icon subtrees.
  // The stylesheet's global switch and original-font markers are reversible.
  function syncSiteFonts() {
    if (!document.body || settings.mode === 'off') return;
    const html = document.documentElement;
    const boundaries = new Set([...document.body.querySelectorAll(FONT_PROTECT)]
      .filter(el => !el.parentElement?.closest(FONT_PROTECT)));
    const removed = [...savedFontVars.keys()].filter(el => !boundaries.has(el));
    const fresh = [...boundaries].filter(el => !savedFontVars.has(el));
    const captureAll = fontsRecapture || !html.hasAttribute(FONT_ROOT);
    for (const el of removed) clearFont(el);
    if (captureAll || fresh.length) {
      html.removeAttribute(FONT_ROOT);
      const originals = (captureAll ? [...boundaries] : fresh)
        .map(el => [el, getComputedStyle(el).fontFamily]);
      for (const [el, family] of originals) {
        if (!family) continue;
        if (!savedFontVars.has(el)) savedFontVars.set(el, {
          value: el.style.getPropertyValue(FONT_VAR),
          priority: el.style.getPropertyPriority(FONT_VAR),
          hadStyle: el.hasAttribute('style')
        });
        el.style.setProperty(FONT_VAR, family);
        setAttr(el, FONT_KEEP, '1');
      }
    }
    setAttr(html, FONT_ROOT, '1');
    fontsDirty = false;
    fontsRecapture = false;
  }
  function touchesProtectedFonts(node) {
    return node.nodeType === Node.ELEMENT_NODE &&
      (node.matches(FONT_PROTECT) || node.hasAttribute(FONT_KEEP) ||
       !!node.querySelector(`${FONT_PROTECT},[${FONT_KEEP}]`));
  }
  function clearTree(root) {
    for (const node of numberChanges.keys()) if (root.contains(node)) restoreNumber(node);
    clearMarks(root);
    root.querySelectorAll(MARKED).forEach(clearMarks);
  }
  function direction(text, mode = settings.mode) { return pcrtlDirection(text, mode); }
  function visibleText(el) {
    // Skip code, math, action labels, and nested controls; never use innerHTML.
    let result = '';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.nodeType === Node.ELEMENT_NODE && node.matches(EXCLUDE)) return NodeFilter.FILTER_REJECT;
        return node.nodeType === Node.TEXT_NODE ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });
    let node;
    while ((node = walker.nextNode())) result += node.nodeValue + ' ';
    return pcrtlStripMarkers(result);
  }
  function isProseDiv(el) {
    if (el.querySelector(ANY_BLOCK)) return false;
    if (el.querySelector('input, select, iframe, canvas, [role="toolbar"]')) return false;
    // Inline source/citation buttons often appear at the end of real prose.
    // They are excluded by visibleText, but don't disqualify the paragraph itself.
    const display = getComputedStyle(el).display;
    if (/flex|grid/.test(display) && el.children.length > 0) return false;
    return true;
  }
  // ChatGPT has several message renderers. Prefer explicit messages; otherwise
  // use the nearest prose block in the main conversation, never the navigation.
  function fallbackRoot(el, main) {
    const group = el.closest(`${TABLE},ul,ol,blockquote`);
    if (group && main.contains(group)) return group;
    const semantic = el.closest(SEMANTIC);
    if (semantic && main.contains(semantic)) return semantic;
    let candidate = el.closest(EXTRA_BLOCK);
    while (candidate && candidate !== main && main.contains(candidate)) {
      if (isProseDiv(candidate) && visibleText(candidate).trim()) {
        let parent = candidate.parentElement;
        while (parent && parent !== main && main.contains(parent) && parent.matches(EXTRA_BLOCK) && isProseDiv(parent)) {
          candidate = parent; parent = parent.parentElement;
        }
        return candidate;
      }
      candidate = candidate.parentElement?.closest(EXTRA_BLOCK);
    }
    return null;
  }
  function rootFor(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || el.closest(EXCLUDE)) return null;
    const role = el.closest(ROLE);
    if (role) return role;
    const turn = el.closest(TURN);
    if (turn) return turn;
    const main = el.closest(MAIN);
    if (!main) return null;
    const prose = el.closest(PROSE + ', article, [role="article"]');
    return prose && main.contains(prose) ? prose : fallbackRoot(el, main);
  }
  function isCandidate(el) { return rootFor(el) === el; }
  function inlineInText(el) {
    if (!el.matches(INLINE) || getComputedStyle(el).display !== 'inline') return false;
    const parent = el.parentElement?.closest('[data-pcrtl-text]');
    // Nested inline spans with dir=auto or unicode-bidi:plaintext can override
    // the paragraph base direction despite the parent being right-aligned.
    return !!parent && !el.closest(NO_NUMBERS);
  }
  function scan(root) {
    if (!root.isConnected || !isCandidate(root)) { clearTree(root); activeRoots.delete(root); return; }
    if (settings.mode === 'off') return;
    activeRoots.add(root);
    // A nonempty sentinel is used so the attribute survives setAttr.
    setAttr(root, 'data-pcrtl-scope', '1');
    const candidates = [root, ...root.querySelectorAll(`${BLOCKS},${ROW}`)];
    for (const el of candidates) {
      if (el.closest(EXCLUDE)) {
        for (const attr of ['data-pcrtl-text','data-pcrtl-flow','data-pcrtl-inline','data-pcrtl-table','data-pcrtl-cell','data-pcrtl-row']) setAttr(el, attr, null); continue;
      }
      if (el.matches(TABLE)) {
        const rows = [...el.querySelectorAll(ROW)].filter(row => row.closest(TABLE) === el);
        const rowCells = row => [...row.querySelectorAll(CELL)].filter(cell => cell.closest(TABLE) === el && cell.closest(ROW) === row);
        let headerCells = [...el.querySelectorAll(HEADER)].filter(h => h.closest(TABLE) === el);
        // A common Markdown table has only th elements in its first row and
        // does not explicitly declare scope or a thead.
        if (!headerCells.length && rows.length) {
          headerCells = rowCells(rows[0]).filter(cell => cell.matches('th:not([scope="row"]),[role="columnheader"]'));
        }
        const headerRows = new Set(headerCells.map(cell => cell.closest(ROW)).filter(Boolean));
        const labels = rows.filter(row => !headerRows.has(row)).map(row => rowCells(row)[0]).filter(Boolean).map(visibleText);
        const flow = pcrtlTableDirection(headerCells.map(visibleText), visibleText(el), settings.mode, labels);
        setAttr(el, 'data-pcrtl-table', flow);
        setAttr(el, 'data-pcrtl-flow', flow);
        setAttr(el, 'data-pcrtl-text', null);
        setAttr(el, 'data-pcrtl-inline', null);
        continue;
      }
      if (el.matches(ROW) && el.closest(TABLE)) {
        const flow = el.closest(TABLE).getAttribute('data-pcrtl-table');
        setAttr(el, 'data-pcrtl-row', flow);
        continue;
      }
      if (el.matches(CELL) && el.closest(TABLE)) {
        const flow = el.closest(TABLE).getAttribute('data-pcrtl-table');
        const text = visibleText(el);
        // Cell alignment follows the whole table, but English and numeric data
        // retain their own LTR reading direction, even in forced RTL mode.
        const local = pcrtlTableCellDirection(text, flow, settings.mode);
        setAttr(el, 'data-pcrtl-cell', flow);
        setAttr(el, 'data-pcrtl-text', local);
        setAttr(el, 'data-pcrtl-flow', null);
        setAttr(el, 'data-pcrtl-inline', null);
        continue;
      }
      if (inlineInText(el)) {
        setAttr(el, 'data-pcrtl-inline', '1');
        setAttr(el, 'data-pcrtl-text', null);
        setAttr(el, 'data-pcrtl-flow', null);
        continue;
      }
      setAttr(el, 'data-pcrtl-inline', null);
      if (el.matches('ul,ol,blockquote')) {
        setAttr(el, 'data-pcrtl-flow', direction(visibleText(el)));
        setAttr(el, 'data-pcrtl-text', el.matches('blockquote') && !el.querySelector(ANY_BLOCK) ? direction(visibleText(el)) : null);
      } else {
        const canStyle = el.matches('p,h1,h2,h3,h4,h5,h6,li,td,th,dt,dd,figcaption,summary') || ((el.matches(EXTRA_BLOCK) || el === root) && (el === root || /^(block|flow-root|list-item|inline-block)$/.test(getComputedStyle(el).display)) && isProseDiv(el));
        const cell = el.closest(CELL);
        const cellFlow = cell?.getAttribute('data-pcrtl-cell');
        const text = canStyle ? visibleText(el) : '';
        setAttr(el, 'data-pcrtl-text', canStyle
          ? (cell && cellFlow ? pcrtlTableCellDirection(text, cellFlow, settings.mode) : direction(text))
          : null);
        setAttr(el, 'data-pcrtl-flow', null);
      }
    }
    formatNumbers(root);
  }
  // Local display-only bidi boundaries are inserted in EXISTING text nodes:
  // no element is split, moved, added or removed from React's DOM tree.
  function restoreNumber(node) {
    const record = numberChanges.get(node);
    if (!record) return;
    if (node.data === record.rendered) node.data = record.original;
    else if (pcrtlStripMarkers(node.data) !== node.data) node.data = pcrtlStripMarkers(node.data);
    numberChanges.delete(node);
  }
  function formatNumbers(root) {
    let run = [], local = null;
    function flushRun() {
      if (!run.length) return;
      const base = local.getAttribute('data-pcrtl-text') || local.getAttribute('data-pcrtl-flow');
      const originals = run.map(node => {
        const record = numberChanges.get(node);
        return record ? (node.data === record.rendered ? record.original : pcrtlStripMarkers(node.data)) : node.data;
      });
      const rendered = pcrtlFormatParts(originals, base);
      for (let i = 0; i < run.length; i++) {
        const node = run[i];
        if (rendered[i] === originals[i]) numberChanges.delete(node);
        else numberChanges.set(node, {original: originals[i], rendered: rendered[i]});
        if (node.data !== rendered[i]) node.data = rendered[i];
      }
      run = [];
      local = null;
    }
    // A block, line break, link, protected code/math or native bidi boundary
    // terminates a run. Inline emphasis can share its surrounding text run.
    function walk(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const parent = node.parentElement;
        const next = parent?.closest('[data-pcrtl-text], [data-pcrtl-flow]');
        if (!next) {
          flushRun();
          restoreNumber(node);
          return;
        }
        if (next !== local) { flushRun(); local = next; }
        run.push(node);
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const blocked = node.matches(EXCLUDE + ',' + NO_NUMBERS);
      const boundary = blocked || (node.matches(ANY_BLOCK + ',br') && !node.hasAttribute('data-pcrtl-inline'));
      if (boundary) flushRun();
      if (blocked) {
        // Restore any markers in a subtree which became protected.
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        let text;
        while ((text = walker.nextNode())) restoreNumber(text);
      } else for (const child of node.childNodes) walk(child);
      if (boundary) flushRun();
    }
    walk(root);
    flushRun();
  }
  // The user's normal text-selection copy must not contain OUR invisible
  // boundaries. Keep rich HTML and the original digit/letter sequence.
  document.addEventListener('copy', event => {
    const selection = document.getSelection();
    if (!event.clipboardData || !selection || selection.isCollapsed) return;
    const selected = selection.toString();
    const clean = pcrtlStripMarkers(selected);
    if (clean === selected) return;
    let ours = false;
    for (let i = 0; i < selection.rangeCount && !ours; i++) {
      const range = selection.getRangeAt(i);
      for (const node of numberChanges.keys()) {
        if (node.isConnected && range.intersectsNode(node)) { ours = true; break; }
      }
    }
    if (!ours) return;
    const html = document.createElement('div');
    for (let i = 0; i < selection.rangeCount; i++) html.append(selection.getRangeAt(i).cloneContents());
    const walker = document.createTreeWalker(html, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) node.data = pcrtlStripMarkers(node.data);
    event.clipboardData.setData('text/plain', clean);
    event.clipboardData.setData('text/html', html.innerHTML);
    event.preventDefault();
  }, true);
  function scanPrompt(el) {
    if (!el.isConnected || !el.matches(PROMPT)) { clearTree(el); activePrompts.delete(el); return; }
    const val = el.matches('textarea,input') ? el.value : el.textContent;
    // An empty editor preserves its native direction. The cursor is never moved.
    setAttr(el, 'data-pcrtl-prompt', settings.mode !== 'off' ? direction(val) : null);
    if (!el.matches('textarea,input')) {
      for (const paragraph of el.querySelectorAll('p')) {
        setAttr(paragraph, 'data-pcrtl-prompt', settings.mode !== 'off' ? direction(paragraph.textContent) : null);
      }
    }
    activePrompts.add(el);
  }
  function flush() {
    frame = 0;
    if (!ready || settings.mode === 'off') { dirty.clear(); dirtyPrompts.clear(); return; }
    for (const el of activeRoots) if (!el.isConnected || !isCandidate(el)) { clearTree(el); activeRoots.delete(el); }
    for (const el of activePrompts) if (!el.isConnected || !el.matches(PROMPT)) { clearTree(el); activePrompts.delete(el); }
    for (const node of numberChanges.keys()) if (!node.isConnected) restoreNumber(node);
    if (fontsDirty || !document.documentElement.hasAttribute(FONT_ROOT)) syncSiteFonts();
    for (const root of dirty) scan(root);
    for (const el of dirtyPrompts) scanPrompt(el);
    dirty.clear(); dirtyPrompts.clear();
  }
  function schedule() { if (ready && !frame) frame = requestAnimationFrame(flush); }
  function queue(el) {
    if (!el) return;
    if (el.nodeType !== Node.ELEMENT_NODE) el = el.parentElement;
    if (!el) return;
    const root = rootFor(el);
    if (root) dirty.add(root);
    const prompt = el.closest(PROMPT);
    if (prompt) dirtyPrompts.add(prompt);
  }
  function discover(el) {
    if (el.nodeType !== Node.ELEMENT_NODE) return;
    queue(el);
    el.querySelectorAll(`${ROLE},${TURN},${PROSE},${PROMPT},${FALLBACK}`).forEach(queue);
  }
  function refresh() {
    if (!document.documentElement) return;
    for (const node of numberChanges.keys()) restoreNumber(node);
    disableSiteFonts();
    document.querySelectorAll(MARKED).forEach(clearMarks);
    activeRoots.clear(); activePrompts.clear(); dirty.clear(); dirtyPrompts.clear();
    if (settings.mode !== 'off') { syncSiteFonts(); discover(document.documentElement); schedule(); }
  }
  const observer = new MutationObserver(records => {
    if (settings.mode === 'off') return;
    for (const record of records) {
      if (record.type === 'characterData' && numberChanges.get(record.target)?.rendered === record.target.data) continue;
      // The streaming renderer can turn an existing span into inline code.
      // Rescan its parent even though rootFor now excludes the code span,
      // and refresh the font boundary on additions AND removals.
      if (record.type === 'attributes' && record.attributeName === 'data-markdown-copy') {
        fontsDirty = true;
        queue(record.target.parentElement);
        queue(record.target);
        continue;
      }
      if (record.type === 'attributes' && ['class','data-math','data-icon','role'].includes(record.attributeName)) {
        const el = record.target;
        if (el.matches(FONT_PROTECT) || el.hasAttribute(FONT_KEEP)) {
          fontsDirty = true;
          if (el.hasAttribute(FONT_KEEP)) fontsRecapture = true;
        }
        // Class changes are common while streaming. Do not trigger an
        // expensive direction scan just because a UI class changed.
        if (record.attributeName !== 'role') continue;
      }
      queue(record.target);
      if (record.type === 'childList') {
        if ([...record.addedNodes, ...record.removedNodes].some(touchesProtectedFonts)) fontsDirty = true;
        for (const node of record.addedNodes) discover(node);
      }
    }
    if (fontsDirty || dirty.size || dirtyPrompts.size) schedule();
  });
  function onInput(event) { queue(event.target); schedule(); }
  observer.observe(document.documentElement, {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ['data-message-author-role', 'data-testid', 'data-turn-id', 'data-message-id', 'data-turn', 'dir', 'role', 'contenteditable', 'class', 'data-math', 'data-icon', 'data-markdown-copy']
  });
  document.addEventListener('input', onInput, true);
  document.addEventListener('compositionend', onInput, true);
  // React navigation and streaming are observed; no timers or polling needed.
  browser.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.pcrtlSettings) return;
    settings = pcrtlSettings(changes.pcrtlSettings.newValue);
    ready = true;
    refresh();
  });
  browser.storage.local.get('pcrtlSettings').then(data => {
    if (!ready) settings = pcrtlSettings(data.pcrtlSettings);
    ready = true; refresh();
  }).catch(() => { ready = true; refresh(); });
})();
