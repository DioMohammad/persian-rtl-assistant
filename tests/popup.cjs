const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const html = fs.readFileSync('extension/popup.html', 'utf8');
assert.deepEqual([...html.matchAll(/type="radio" name="mode" value="([^"]+)"/g)].map(m=>m[1]), ['auto','off']);
assert.doesNotMatch(html, /type="checkbox"|id="preview"|print\(/);
assert.match(html, /Persian RTL Assistant · 1\.0\.5/);
assert.match(html, /توسعه‌دهنده: <bdi dir="ltr">DioMohammad<\/bdi>/);
const links = [...html.matchAll(/<a href="([^"]+)" target="_blank" rel="noopener noreferrer">([\s\S]*?)<\/a>/g)];
assert.deepEqual(links.map(m => m[1]), ['https://github.com/DioMohammad', 'https://t.me/kavosh_gar']);
assert.equal((html.match(/<a\s/g) || []).length, 2);
for (const [,url,body] of links) {
 assert.match(body, /<svg class="social-icon"[^>]+aria-hidden="true"/, url);
 assert.match(body, /<path[^>]+d="/, url);
 assert.match(body, /<\/svg><span>[^<]+<\/span>$/, url);
 assert.doesNotMatch(body, /(?:href|src)="https?:/);
}
assert.doesNotMatch(fs.readFileSync('extension/popup.css', 'utf8'), /footer:has\(#status:empty\)/);
const modes = ['auto','off'].map(value => ({value,checked:false,addEventListener(event, callback){this[event]=callback;}}));
const status={textContent:'', dataset:{}};
let saved={mode:'rtl',prompt:false,tables:false,numbers:false};
const ctx=vm.createContext({document:{querySelectorAll:()=>modes,getElementById:()=>status},browser:{storage:{local:{get:async()=>({pcrtlSettings:saved}),set:async(obj)=>{saved=JSON.parse(JSON.stringify(obj.pcrtlSettings));}}}}});
vm.runInContext(fs.readFileSync('extension/settings.js','utf8'),ctx);
vm.runInContext(fs.readFileSync('extension/popup.js','utf8'),ctx);
(async()=>{
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(modes[0].checked,true,'Legacy always-RTL/disabled switches migrate to Smart');
 assert.equal(modes[1].checked,false);
 modes[0].checked=false;modes[1].checked=true;modes[1].change();
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(saved,{mode:'off'});
 modes[1].checked=false;modes[0].checked=true;modes[0].change();
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(saved,{mode:'auto'});
 assert.equal(status.textContent,'تنظیمات ذخیره شد.');
 console.log('PASS: two modes only, legacy settings migration, off/on persistence, no demo or individual switches, and both safe developer links.');
})();
