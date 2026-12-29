/* Shared settings. No network access or external dependencies. */
const PCRTL_DEFAULTS = Object.freeze({ mode: 'auto' });
function pcrtlSettings(value = {}) {
  // Migrate old settings: the smart mode always enables every correction.
  return { mode: value && value.mode === 'off' ? 'off' : 'auto' };
}

/* Match balanced parentheses, brackets and braces, including nested groups.
   Incomplete or mismatched delimiters during streaming are left untouched. */
function pcrtlBracketPairs(text) {
  const close = new Map([['(', ')'], ['[', ']'], ['{', '}']]);
  const stack = [], pairs = new Map();
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (close.has(c)) stack.push([i, close.get(c)]);
    else if (c === ')' || c === ']' || c === '}') {
      if (stack.length && stack[stack.length - 1][1] === c) {
        pairs.set(stack.pop()[0], i);
      } else stack.length = 0;
    }
  }
  return pairs;
}

/* Determine the language of the sentence, not of its parenthetical
   translations. If all the letters are bracketed, use the whole text.
   Preserve Persian sentences starting with a Latin technical term. */
function pcrtlDirection(text, mode = 'auto') {
  if (mode === 'off') return null;
  const rtlScript = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
  const letter = /\p{L}/u;
  const pairs = pcrtlBracketPairs(text);
  let outside = '';
  for (let i = 0; i < text.length; i++) {
    if (pairs.has(i)) { i = pairs.get(i); outside += ' '; }
    else outside += text[i];
  }
  if (!letter.test(outside)) outside = text;
  let rtl = 0, ltr = 0, first = '', last = '';
  for (const c of outside) {
    if (!letter.test(c)) continue;
    last = rtlScript.test(c) ? 'rtl' : 'ltr';
    if (last === 'rtl') rtl++; else ltr++;
    if (!first) first = last;
  }
  if (!first) return null;
  if (first === 'rtl') return 'rtl';
  const ratio = rtl / (rtl + ltr);
  return rtl >= 2 && (ratio >= .45 || (last === 'rtl' && ratio >= .30)) ? 'rtl' : 'ltr';
}

/* An RTL table supplies the context for a mixed-language cell. Even a
 * single Persian conjunction (e.g. NumPy و Pandas) makes the reading
 * order RTL. Pure Latin identifiers and numeric values remain LTR.
 * Outside tables the paragraph's own language determines direction. */
// Numeric sequences with an explicit arrow differ from an isolated value.
// In a Persian table, "first ← second" is meant to be read right-to-left.
// Preserve the actual arrow and render each magnitude as an LTR isolate.
// Restrict the rule to numeric sequences; do not reinterpret prose,
// code-like expressions, or bidirectional/mixed arrow chains.
function pcrtlTableArrowDirection(text, tableFlow) {
  if (tableFlow !== 'rtl') return null;
  const plain = pcrtlStripMarkers(text).trim();
  const parts = plain.split(/([←⟵⇐⬅→⟶⇒➡]\uFE0F?)/u);
  if (parts.length < 3) return null;
  const quantities = parts.filter((_, i) => i % 2 === 0);
  const arrows = parts.filter((_, i) => i % 2 === 1);
  // Start with a numerical value and allow signs, separators, percentages,
  // optional currency or common short Latin measurement-unit suffixes.
  const quantity = /^\s*[([]?\s*[$€£¥]?\s*[+\-−±]?\s*\p{Nd}+(?:[.,٬٫:/\-–−\u00a0\u202f\u2009]\p{Nd}+)*(?:[eE][+\-−]?\p{Nd}+)?(?:\s*(?:[%٪‰]|[°℃℉][CF]?|[A-Za-zµμΩ]+(?:[./·][A-Za-zµμΩ]+)*(?:[²³⁻¹⁰]+|\^[+\-−]?\p{Nd}+)?)|\s*[$€£¥])?\s*[)\]]?\s*$/u;
  if (!quantities.every(value => quantity.test(value))) return null;
  if (arrows.every(arrow => /^[←⟵⇐⬅]/u.test(arrow))) return 'rtl';
  if (arrows.every(arrow => /^[→⟶⇒➡]/u.test(arrow))) return 'ltr';
  return null;
}

function pcrtlTableCellDirection(text, tableFlow, mode = 'auto') {
  if (mode === 'off') return null;
  const arrowDirection = pcrtlTableArrowDirection(text, tableFlow);
  if (arrowDirection) return arrowDirection;
  if (tableFlow === 'rtl' && /[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(text)) {
    if ([...text].some(c => /\p{L}/u.test(c) && /[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(c))) return 'rtl';
  }
  return pcrtlDirection(text, 'auto') || (/\p{N}/u.test(text) ? 'ltr' : tableFlow);
}

/* The first descriptive column and row labels are stronger language cues
 * than a majority of short English technical column names or values. */
function pcrtlTableDirection(headers, body, mode = 'auto', rowLabels = []) {
  if (mode === 'off') return null;
  const dirs = headers.map(t => pcrtlDirection(t, 'auto')).filter(Boolean);
  const labels = rowLabels.map(t => pcrtlDirection(t, 'auto')).filter(Boolean);
  if (dirs[0] === 'rtl') return 'rtl';
  if (dirs.filter(d => d === 'rtl').length > dirs.length / 2) return 'rtl';
  if (labels.filter(d => d === 'rtl').length > labels.length / 2) return 'rtl';
  // Preserve ordinary English tables; fall back to the body for a table
  // without any readable header or first-column labels.
  if (dirs.length || labels.length) return 'ltr';
  return pcrtlDirection(body, 'auto');
}

/* Own, reversible bidi isolates. Directional marks identify our boundaries
   and also keep signs/punctuation stable at the edge of numerical runs. */
const PCRTL_LRI = '\u2066\u200e';
const PCRTL_PDI = '\u200e\u2069';
const PCRTL_RLI = '\u2067\u200f';
const PCRTL_RPDI = '\u200f\u2069';
function pcrtlStripMarkers(text) {
  for (const marker of [PCRTL_LRI, PCRTL_PDI, PCRTL_RLI, PCRTL_RPDI]) {
    text = text.split(marker).join('');
  }
  return text;
}

function pcrtlBidiEdits(text, base = 'rtl') {
  if (/[\u2066-\u2069\u202a-\u202e]/u.test(text)) return [];
  if (!/[([{]/u.test(text) && (base !== 'rtl' || !/[0-9۰-۹٠-٩]/u.test(text))) return [];
  const digit = '[0-9۰-۹٠-٩]';
  const num = String.raw`${digit}+(?:[.,٬٫:/\-–−\u00a0\u202f\u2009]${digit}+)*(?:[eE][+\-−]?${digit}+)?`;
  const prefix = String.raw`(?:[A-Za-z][A-Za-z0-9._'-]*[ \t\u00a0\u202f\u2009]+){0,4}`;
  const value = String.raw`${prefix}(?:[vV])?(?:[$€£¥][ \t\u00a0\u202f\u2009]*)?[+\-−±]?${num}`;
  const unit = String.raw`(?:[ \t\u00a0\u202f\u2009]*(?:[°℃℉][CF]?|[%٪‰]|[A-Za-zµμΩ]+(?:[./·][A-Za-zµμΩ]+)*(?:[²³⁻¹⁰]+|\^[+\-−]?${digit}+)?)|(?:[ \t\u00a0\u202f\u2009]*[$€£¥]))?`;
  const quantity = String.raw`${value}${unit}(?:[ \t\u00a0\u202f\u2009]*[%٪‰])?`;
  const pattern = new RegExp(String.raw`(?<![\p{L}\p{N}_])(?:${quantity})(?![\p{L}\p{N}_])`, 'gu');
  const pairs = pcrtlBracketPairs(text);
  const edits = [];
  function open(at, dir) { edits.push({at, opening: true, marker: dir === 'rtl' ? PCRTL_RLI : PCRTL_LRI}); }
  function close(at, dir) { edits.push({at, opening: false, marker: dir === 'rtl' ? PCRTL_RPDI : PCRTL_PDI}); }
  function numbers(start, end, dir) {
    if (dir !== 'rtl' || start === end) return;
    for (const match of text.slice(start, end).matchAll(pattern)) {
      const index = start + match.index;
      open(index, 'ltr'); close(index + match[0].length, 'ltr');
    }
  }
  // A Latin identifier and its bracketed qualifier form one LTR expression.
  // Limit attachment to adjacent Latin/numeric tokens, not Persian words,
  // arrows or sentence separators. This also covers versions and C++/C#.
  const space = String.raw`[ \t\u00a0\u202f\u2009]`;
  const token = String.raw`[+\-−±]?(?:[\p{Script=Latin}\p{Nd}°℃℉%٪‰µμΩ]|[.$€£¥](?=[\p{Script=Latin}\p{Nd}]))(?:[\p{Script=Latin}\p{M}\p{Nd}._+#'’°℃℉%٪‰µμΩ²³/·−–-]|[,٬٫:](?=\p{Nd}))*`;
  const phrase = String.raw`${token}(?:${space}+${token})*`;
  const tail = new RegExp(String.raw`(?<![\p{L}\p{N}_])${phrase}${space}*$`, 'u');
  const head = new RegExp(String.raw`^${space}*${phrase}(?![\p{L}\p{N}_])`, 'u');
  const gap = new RegExp(String.raw`^${space}*`, 'u');
  function groupDirection(i, j, dir) {
    const inner = text.slice(i + 1, j);
    // Preserve the established right-to-left numerical arrow convention.
    if (dir === 'rtl' && pcrtlTableArrowDirection(inner, dir) === 'rtl') return 'rtl';
    return pcrtlDirection(inner) || (/\p{N}/u.test(inner) ? 'ltr' : dir);
  }
  function walk(start, end, dir, depth) {
    if (depth >= 48) return; // bound work on pathological nesting
    let plainStart = start;
    for (let i = start; i < end; i++) {
      const j = pairs.get(i);
      if (j === undefined || j >= end) continue;
      const local = groupDirection(i, j, dir);
      if (dir === 'rtl' && local === 'ltr') {
        const previous = text.slice(plainStart, i).match(tail);
        // Attach the preceding technical name/quantity to its qualifier,
        // keeping a single isolate across inline nodes and nested groups.
        const begin = previous ? plainStart + previous.index : i;
        let finish = j + 1;
        let attached = !!previous;
        while (finish < end) {
          const rest = text.slice(finish, end);
          const following = rest.match(head);
          if (following && /\p{Script=Latin}/u.test(following[0])) {
            finish += following[0].length;
            attached = true;
          }
          // With an attached name, consecutive bracket annotations are
          // part of the same expression (e.g. NumPy (2.5) [stable]).
          const next = finish + text.slice(finish, end).match(gap)[0].length;
          const nextEnd = pairs.get(next);
          if (!attached || nextEnd === undefined || nextEnd >= end ||
              groupDirection(next, nextEnd, dir) !== 'ltr') break;
          finish = nextEnd + 1;
        }
        numbers(plainStart, begin, dir);
        open(begin, 'ltr');
        walk(begin, finish, 'ltr', depth + 1);
        close(finish, 'ltr');
        i = finish - 1;
        plainStart = finish;
        continue;
      }
      numbers(plainStart, i, dir);
      if (local !== dir) open(i, local);
      walk(i + 1, j, local, depth + 1);
      if (local !== dir) close(j + 1, local);
      i = j;
      plainStart = j + 1;
    }
    numbers(plainStart, end, dir);
  }
  walk(0, text.length, base, 0);
  return edits;
}

/* Format contiguous inline text without splitting or wrapping React nodes.
   An opening boundary belongs to the following character's node, a closing
   boundary to the previous one. Thus even groups spanning emphasis work. */
function pcrtlFormatParts(parts, base = 'rtl') {
  const edits = pcrtlBidiEdits(parts.join(''), base);
  let offset = 0, cursor = 0;
  return parts.map(part => {
    if (!part.length) return part;
    const end = offset + part.length;
    let rendered = '', pos = 0;
    while (cursor < edits.length) {
      const edit = edits[cursor];
      if (edit.at > end || (edit.at === end && edit.opening)) break;
      const at = edit.at - offset;
      rendered += part.slice(pos, at) + edit.marker;
      pos = at;
      cursor++;
    }
    rendered += part.slice(pos);
    offset = end;
    return rendered;
  });
}
function pcrtlIsolateNumbers(text, base = 'rtl') {
  return pcrtlFormatParts([text], base)[0];
}
