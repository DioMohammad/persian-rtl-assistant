const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync('extension/settings.js','utf8'),ctx);
const dir = (text,mode) => ctx.pcrtlDirection(text,mode);
const modes = [
 ['سلام دنیا','auto','rtl'], ['چطور هستی؟','auto','rtl'], ['معادلات کنترل PID','auto','rtl'],
 ['MATLAB برای شبیه سازی کاربرد دارد.','auto','rtl'], ['PID چیست؟','auto','rtl'],
 ['English paragraph','auto','ltr'], ['100 kg','auto','ltr'], ['مرحله ۱۰','auto','rtl'],
 ['۱۲۳۴۵','auto',null], ['1234','auto',null], ['...','auto',null], ['','auto',null], ['🚀','auto',null],
 ['שלום','auto','rtl'], ['مرحبا','auto','rtl'], ['A long English paragraph with a brief reference to فارسی.','auto','ltr'],
 ['English paragraph','auto','ltr'], ['سلام','off',null], ['English','off',null], ['あいうえお','auto','ltr'],
 ['T = 100 N','auto','ltr'], ['(Python) این زبان کاربردی است','auto','rtl'], ['👨‍🚀 سلام','auto','rtl'],
 ['SpaceX موفق شد هر دو مرحله Starship را در یک مأموریت مداری بازیابی کند.','auto','rtl'],
 ['Rocket Lab رسماً شرکت Iridium را خرید و وارد بازار مخابرات شد.','auto','rtl'],
 ['SpaceX، Starship و Super Heavy در شانزدهمین پرواز بازیابی شدند.','auto','rtl'],
 ['Spaceflight Now و Reuters و Satellite Today این خبر را منتشر کردند.','auto','rtl']
];
for(const [text,mode,expected] of modes) assert.equal(dir(text,mode),expected,`${text} ${mode}`);
const normal = (obj) => JSON.parse(JSON.stringify(ctx.pcrtlSettings(obj)));
assert.deepEqual(normal(undefined),{mode:'auto'});
assert.deepEqual(normal({mode:'off',prompt:false,tables:false,numbers:false}),{mode:'off'});
assert.deepEqual(normal({mode:'bad',prompt:'yes',tables:0}),{mode:'auto'});
assert.deepEqual(normal({mode:'rtl',prompt:false,tables:false,numbers:false}),{mode:'auto'});
assert.deepEqual(normal({mode:'auto',prompt:false,tables:false,numbers:false}),{mode:'auto'});
assert.deepEqual(normal(null),{mode:'auto'});
const m = JSON.parse(fs.readFileSync('extension/manifest.json'));
assert.equal(m.manifest_version,3);
assert.deepEqual(m.permissions,['storage']);
assert.deepEqual(m.content_scripts[0].matches,['https://chatgpt.com/*','https://chat.openai.com/*']);
for(const f of [...m.content_scripts[0].js,...m.content_scripts[0].css,m.action.default_popup,...Object.values(m.icons)]) assert.ok(fs.existsSync('extension/'+f),f);
const tableCases = [
 [['نام پرتابگر','شرکت','کشور'],'Falcon 9 SpaceX United States Electron Rocket Lab','auto','rtl'],
 [['Language','Application'],'زبان برنامه نویسی هوش مصنوعی','auto','ltr'],
 [['شرکت','Country'],'data','auto','rtl'],
 [['Company','کشور'],'داده','auto','ltr'],
 [[], 'نام جرم سرعت','auto','rtl'],
 [['Company'], 'data','auto','ltr'],
 [['شرکت'], 'داده','off',null]
];
for(const [headers,body,mode,expected] of tableCases) assert.equal(ctx.pcrtlTableDirection(headers,body,mode),expected);
const mixedTableCases = [
  // Regression: Persian first header and descriptive Persian rows; two English headings.
  [['قابلیت','Engineering Build','User Build'], 'قابلیت Engineering Build User Build فعال و غیرفعال کردن روی زمین تغییر وضعیت حین پرواز جلوگیری از تداخل جویستیک فیزیکی', ['فعال و غیرفعال کردن روی زمین','تغییر وضعیت حین پرواز','جلوگیری از تداخل جویستیک فیزیکی','حفاظت‌های ارتباطی و Failsafe','حفظ ظاهر فعلی'], 'rtl'],
  [['قابلیت','Engineering Build','User Build','Version'], 'mixed', [], 'rtl'],
  [['Feature','Engineering Build','User Build'], 'Feature Engineering Build User Build', ['فعال‌سازی','حفظ وضعیت','حفاظت'], 'rtl'],
  [['Feature','Engineering Build','User Build'], 'Feature Engineering Build User Build', ['Enable controls','Preserve state','Failsafe'], 'ltr'],
  [['Name','Company','Country'], 'English values and a Persian country', ['Falcon 9','Electron','Ariane 6'], 'ltr'],
  [['Feature','حالت مهندسی','حالت کاربر'], 'mixed', ['Enable','Disable'], 'rtl'],
  [[], 'mixed', ['قابلیت','محاسبه زمان'], 'rtl'],
  [[], 'mixed', ['Falcon 9','Electron'], 'ltr'],
  [['قابلیت','Engineering Build','User Build'], 'mixed', [], 'rtl'],
  [['','قابلیت','Engineering Build'], 'mixed', [], 'rtl']
];
for(const [headers,body,labels,expected] of mixedTableCases) assert.equal(ctx.pcrtlTableDirection(headers,body,'auto',labels),expected,JSON.stringify(headers));
assert.equal(ctx.pcrtlTableDirection(['قابلیت','English'],'mixed','off',['فارسی']),null);
assert.equal(ctx.pcrtlTableDirection(['Feature'],'English','auto',['English']),'ltr');
const quantities = [
 ['جرم فضاپیما: 15,234 kg','15,234 kg'],
 ['سرعت اولیه: 1,694 m/s','1,694 m/s'],
 ['شتاب گرانشی ماه: 1.62 m/s²','1.62 m/s²'],
 ['نسخه نرم‌افزار: v1.0.1','v1.0.1'],
 ['دمای محیط: ‎−25°C','−25°C'],
 ['بازه سرعت 10–20 km/h','10–20 km/h'],
 ['توان 25 kW','25 kW'],
 ['نسخه Python 3.13.18','Python 3.13.18'],
 ['درصد ۹۵٪ است','۹۵٪'],
 ['تاریخ ۱۴۰۵/۱۰/۰۵','۱۴۰۵/۱۰/۰۵'],
 ['به کمک (PID) طراحی شد','(PID)'],
 ['۱٬۲۳۴ kg','۱٬۲۳۴ kg'],
 ['15,234\u00a0kg','15,234\u00a0kg'],
 ['سرعت 1.62 m/s^2','1.62 m/s^2'],
 ['مقدار 10e-6 W','10e-6 W']
];
for (const [source,chunk] of quantities) {
 const isolated = ctx.pcrtlIsolateNumbers(source);
 assert.ok(isolated.includes('\u2066\u200e'+chunk+'\u200e\u2069'), source);
 assert.equal(ctx.pcrtlStripMarkers(isolated),source);
 assert.equal(ctx.pcrtlIsolateNumbers(isolated),isolated);
}
assert.equal(ctx.pcrtlIsolateNumbers('آیا Python بهتر از MATLAB است؟'),'آیا Python بهتر از MATLAB است؟');
assert.equal(ctx.pcrtlIsolateNumbers('متن \u206610 kg\u2069'),'متن \u206610 kg\u2069');
const css=fs.readFileSync('extension/content.css','utf8');
assert.match(css,/\[data-pcrtl-cell="rtl"\][^{}]*\{\s*text-align: right !important/);
assert.match(css,/\[data-pcrtl-cell="ltr"\][^{}]*\{\s*text-align: left !important/);
console.log(`PASS: ${modes.length} direction cases, ${tableCases.length + mixedTableCases.length + 2} table direction cases, ${quantities.length} numeric grouping & restoration cases, settings, manifest and CSS.`);
