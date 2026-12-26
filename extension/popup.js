'use strict';
const modes = [...document.querySelectorAll('input[name="mode"]')];
const promptToggle = document.getElementById('prompt');
const tables = document.getElementById('tables');
const numbers = document.getElementById('numbers');
const status = document.getElementById('status');
const preview = document.getElementById('preview');
let saveQueue = Promise.resolve();
function show(settings) {
  modes.forEach(input => { input.checked = input.value === settings.mode; });
  promptToggle.checked = settings.prompt;
  tables.checked = settings.tables;
  numbers.checked = settings.numbers;
  promptToggle.disabled = tables.disabled = numbers.disabled = settings.mode === 'off';
  preview.dataset.mode = settings.mode;
}
function change() {
  const settings = pcrtlSettings({ mode: modes.find(i => i.checked)?.value, prompt: promptToggle.checked, tables: tables.checked, numbers: numbers.checked });
  show(settings);
  status.textContent = 'در حال ذخیره…';
  status.dataset.error = 'false';
  saveQueue = saveQueue.catch(() => {}).then(() => browser.storage.local.set({ pcrtlSettings: settings }))
    .then(() => { status.textContent = 'تنظیمات ذخیره شد.'; })
    .catch(() => { status.textContent = 'ذخیره تنظیمات انجام نشد.'; status.dataset.error = 'true'; });
}
(async () => {
  try {
    const data = await browser.storage.local.get('pcrtlSettings');
    show(pcrtlSettings(data.pcrtlSettings));
    status.textContent = 'آماده';
  } catch {
    show(PCRTL_DEFAULTS);
    status.textContent = 'خواندن تنظیمات انجام نشد.';
    status.dataset.error = 'true';
  }
  [...modes, promptToggle, tables, numbers].forEach(el => el.addEventListener('change', change));
})();
