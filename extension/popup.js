'use strict';
const modes = [...document.querySelectorAll('input[name="mode"]')];
const status = document.getElementById('status');
let saveQueue = Promise.resolve();
function show(settings) {
  modes.forEach(input => { input.checked = input.value === settings.mode; });
}
function change() {
  const settings = pcrtlSettings({ mode: modes.find(input => input.checked)?.value });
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
    status.textContent = '';
  } catch {
    show(PCRTL_DEFAULTS);
    status.textContent = 'خواندن تنظیمات انجام نشد.';
    status.dataset.error = 'true';
  }
  modes.forEach(input => input.addEventListener('change', change));
})();
