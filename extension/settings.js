/* Shared settings. No network access or external dependencies. */
const PCRTL_DEFAULTS = Object.freeze({ mode: 'auto', prompt: true, tables: true, numbers: true });
function pcrtlSettings(value = {}) {
  if (!value || typeof value !== 'object') value = {};
  return {
    mode: ['auto', 'rtl', 'off'].includes(value.mode) ? value.mode : PCRTL_DEFAULTS.mode,
    prompt: typeof value.prompt === 'boolean' ? value.prompt : PCRTL_DEFAULTS.prompt,
    tables: typeof value.tables === 'boolean' ? value.tables : PCRTL_DEFAULTS.tables,
    numbers: typeof value.numbers === 'boolean' ? value.numbers : PCRTL_DEFAULTS.numbers
  };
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
  if (mode === 'rtl') return 'rtl';
  return first === 'rtl' || (rtl >= 2 && rtl / (rtl + ltr) >= .16) ? 'rtl' : 'ltr';
}


/* A table's reading direction is chosen from its headers, not Latin cell values. */
function pcrtlTableDirection(headers, body, mode = 'auto') {
  if (mode === 'off') return null;
  if (mode === 'rtl') return 'rtl';
  const dirs = headers.map(t => pcrtlDirection(t, 'auto')).filter(Boolean);
  if (!dirs.length) return pcrtlDirection(body, 'auto');
  const rtl = dirs.filter(d => d === 'rtl').length;
  return rtl > dirs.length / 2 || (rtl === dirs.length / 2 && dirs[0] === 'rtl') ? 'rtl' : 'ltr';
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
