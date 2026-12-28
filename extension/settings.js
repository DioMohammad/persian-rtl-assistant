/* Shared settings. No network access or external dependencies. */
const PCRTL_DEFAULTS = Object.freeze({ mode: 'auto' });
function pcrtlSettings(value = {}) {
  // Migrate old settings: the smart mode always enables every correction.
  return { mode: value && value.mode === 'off' ? 'off' : 'auto' };
}

/* Direction is computed from letters, not punctuation, Arabic digits or math.
   English technical terms at the beginning of Persian sentences are common. */
function pcrtlDirection(text, mode = 'auto') {
  const rtlScript = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
  const letter = /\p{L}/u;
  let rtl = 0, ltr = 0, first = '';
  for (const c of text) {
    if (!letter.test(c)) continue;
    if (rtlScript.test(c)) { rtl++; if (!first) first = 'rtl'; }
    else { ltr++; if (!first) first = 'ltr'; }
  }
  if (!first || mode === 'off') return null;
  return first === 'rtl' || (rtl >= 2 && rtl / (rtl + ltr) >= .16) ? 'rtl' : 'ltr';
}


/* An RTL table supplies the context for a mixed-language cell. Even a
 * single Persian conjunction (e.g. NumPy و Pandas) makes the reading
 * order RTL. Pure Latin identifiers and numeric values remain LTR.
 * Outside tables the existing paragraph heuristic is unchanged. */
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

/* LRI/PDI boundaries keep a signed quantity, its units, or a Latin/numeric
 * parenthesis together in the Unicode bidi algorithm. The internal LRM pair
 * also identifies OUR formatting so ordinary copy/restore can remove it. */
const PCRTL_LRI = '\u2066\u200e';
const PCRTL_PDI = '\u200e\u2069';
function pcrtlStripMarkers(text) {
  return text.split(PCRTL_LRI).join('').split(PCRTL_PDI).join('');
}
function pcrtlIsolateNumbers(text) {
  // Leave native, already-isolated text alone, including intentional bidi controls.
  if (/[\u2066-\u2069\u202a-\u202e]/u.test(text)) return text;
  const digit = '[0-9۰-۹٠-٩]';
  const num = String.raw`${digit}+(?:[.,٬٫:/\-–−\u00a0\u202f\u2009]${digit}+)*(?:[eE][+\-−]?${digit}+)?`;
  const prefix = String.raw`(?:[A-Za-z][A-Za-z0-9._'-]*[ \t\u00a0\u202f\u2009]+){0,4}`;
  const value = String.raw`${prefix}(?:[vV])?(?:[$€£¥][ \t\u00a0\u202f\u2009]*)?[+\-−±]?${num}`;
  const unit = String.raw`(?:[ \t\u00a0\u202f\u2009]*(?:[°℃℉][CF]?|[%٪‰]|[A-Za-zµμΩ]+(?:[./·][A-Za-zµμΩ]+)*(?:[²³⁻¹⁰]+|\^[+\-−]?${digit}+)?)|(?:[ \t\u00a0\u202f\u2009]*[$€£¥]))?`;
  const quantity = String.raw`${value}${unit}(?:[ \t\u00a0\u202f\u2009]*[%٪‰])?`;
  // Entire Latin/numeric parentheses or square brackets, but never Persian prose.
  const group = String.raw`(?:\([A-Za-z0-9۰-۹٠-٩+\-−±][A-Za-z0-9۰-۹٠-٩ \t.,:/+\-−±%°µμΩ²³^=_]*\)|\[[A-Za-z0-9۰-۹٠-٩+\-−±][A-Za-z0-9۰-۹٠-٩ \t.,:/+\-−±%°µμΩ²³^=_]*\])`;
  const pattern = new RegExp(String.raw`(?<![\p{L}\p{N}_])(?:${group}|${quantity})(?![\p{L}\p{N}_])`, 'gu');
  return text.replace(pattern, chunk => PCRTL_LRI + chunk + PCRTL_PDI);
}
