Persian RTL Assistant — نسخه 1.0.5

افزونه مستقل فایرفاکس برای خوانایی گفتگوهای فارسی در ChatGPT. این افزونه محصول رسمی OpenAI یا Mozilla نیست و از طرف آن‌ها تأیید یا پشتیبانی نشده است.

نصب آزمایشی:
1. افزونه راست‌چین قبلی را در about:addons غیرفعال کنید تا تداخل نداشته باشند.
2. آدرس about:debugging#/runtime/this-firefox را در Firefox باز کنید.
3. روی Load Temporary Add-on کلیک کنید و فایل ZIP افزونه را انتخاب کنید. اگر انتخاب ZIP ممکن نبود، آن را استخراج و manifest.json را انتخاب کنید.
4. صفحه ChatGPT را بازخوانی (Refresh) کنید.
5. از منوی Extensions (آیکون پازل) افزونه را باز کنید؛ می‌توانید آن را به نوار ابزار سنجاق کنید.

حالت‌های نمایش:
- هوشمند: جهت هر پاراگراف، جدول، کادر نوشتن پیام و اعداد به صورت خودکار اصلاح می‌شود؛ کد و فرمول خوانا باقی می‌مانند.
- خاموش: تغییرات افزونه حذف می‌شوند.

حریم خصوصی:
فقط روی chatgpt.com و chat.openai.com فعال است. متن‌ها تنها در مرورگر برای تشخیص جهت تحلیل می‌شوند. هیچ داده‌ای به سرور ارسال نمی‌شود و تنها تنظیمات افزونه به صورت محلی ذخیره می‌شوند. داده‌های گفتگو ذخیره نمی‌شوند. هیچ کتابخانه یا فونت آنلاین ندارد.

نکات:
- نصب آزمایشی تا زمان راه‌اندازی مجدد Firefox برقرار است. برای نصب دائمی در Firefox معمولی، افزونه باید توسط Mozilla امضا شود؛ این نسخه هنوز امضا نشده است.
- افزونه محتوای اصلی گفتگو و ترتیب منطقی حرف‌ها و رقم‌ها را تغییر نمی‌دهد. برای نمایش درست عدد و واحد، نشانه‌های نامرئی جهت‌یابی فقط در نسخه محلی متن نمایش داده می‌شوند؛ با خاموش‌کردن افزونه، این نشانه‌ها حذف می‌شوند. کپی عادی متن انتخاب‌شده نیز از این نشانه‌های افزوده پاک‌سازی می‌شود.
- از بازخورد شما برای اصلاح انتخابگرهای نسخه‌های بعدی ChatGPT استفاده خواهد شد. اجزای داخل iframe و بخش‌های بیرون از گفتگو عمداً دست‌کاری نمی‌شوند.
- نسخه حداقل Firefox: 140.

تغییرات 1.0.1
- اجبار جهت واقعی Unicode Bidi در سطح پاراگراف، به جای صرفاً تراز متن؛ رفع حالت جمله‌های فارسی که با واژه انگلیسی مثل SpaceX شروع می‌شوند.
- اصلاح جهت عناصر درون‌خطی متن (بولد، ایتالیک و غیره) بدون تغییر محتوای آن‌ها.
- پشتیبانی از ساختارهای جدیدتر نمایش گفتگو با انتخابگر جایگزین برای متن در ناحیه اصلی سایت.
- تغییر محدود به متن گفتگو و حفظ کد و فرمول‌ها.

تغییرات 1.0.2
- تراز همه سلول‌های جدول فارسی از راست، همراه با جهت مستقل خواندن متن انگلیسی و حفظ ترتیب ستون‌ها.
- جهت جدول بر اساس زبان عنوان ستون‌ها تعیین می‌شود؛ جدول‌های انگلیسی چپ‌چین باقی می‌مانند.
- عدد، واحد انگلیسی و علامت مثبت یا منفی به شکل یک عبارت مستقل چپ‌به‌راست در متن فارسی نمایش داده می‌شوند؛ مثلا 15,234 kg و 1,694 m/s و 1.62 m/s².
- گزینه مستقل «اصلاح ترتیب عدد و واحد» به پنل اضافه شد. فرمول‌ها، کدها و پیوندها دست‌نخورده‌اند.

تغییرات 1.0.3 (بسته پیشنهادی برای انتشار عمومی)
- نام و شناسه مستقل Persian RTL Assistant جایگزین نام و شناسه آزمایشی قبلی شدند.
- عملکرد راست‌چین، اصلاح عدد و واحد، پنل تنظیمات و حفظ کد و فرمول‌ها از نسخه آزمایش‌شده 1.0.2 بدون تغییر باقی مانده‌اند.
- محتوای پنل، توضیحات افزونه و بیانیه عدم وابستگی برای شفافیت در انتشار به‌روزرسانی شدند.
- شناسه جدید است؛ پیش از نصب این نسخه، نسخه آزمایشی قبلی را حذف یا غیرفعال کنید تا تداخلی رخ ندهد. تنظیمات افزونه قبلی به شناسه جدید منتقل نمی‌شوند.
- این بسته هنوز توسط Mozilla امضا یا تأیید نشده است.

English information for reviewers
Persian RTL Assistant is an independently developed extension that adjusts the presentation of Persian and mixed-direction text on chatgpt.com and chat.openai.com. It is not affiliated with or endorsed by OpenAI or Mozilla.

Privacy: All processing happens in the local browser. The extension sends no data to any external service, and stores only display preferences in browser.storage.local. No conversation content, browsing history, credentials, or telemetry are retained or transmitted. The manifest declares no data collection or transmission. The extension only processes the supported websites to apply reading direction, table alignment, and numeric formatting. Copy cleanup only runs on a user-initiated copy event involving the extension's own formatting marks.

Test: Open a supported website and view a conversation containing Persian text, English text, a Persian table with English data, and quantities such as 15,234 kg and 1,694 m/s. Open the extension popup, switch between Smart (all formatting corrections enabled) and Off, and verify that the changes can be switched off.

Source: The package contains readable, unminified JavaScript and CSS with no build step or external runtime dependencies. The icon is original.

تغییرات 1.0.4 (نسخه آزمایشی)
- اصلاح جهت جدول‌هایی که ستون اول آن‌ها فارسی است اما بیشتر عنوان‌های دیگر انگلیسی هستند.
- تشخیص زبان جدول با استفاده از عنوان اول، اکثریت عنوان‌ها و برچسب‌های توصیفی ستون اول.
- حفظ جهت جدول‌های انگلیسی و تمام امکانات قبلی.

- ساده‌سازی پنل تنظیمات به دو حالت هوشمند و خاموش؛ همه قابلیت‌ها در حالت هوشمند فعال هستند.
- حذف گزینه‌های جداگانه و کادر نمونه کد.

تغییرات 1.0.5
- افزودن پیوندهای گیت‌هاب و تلگرام توسعه‌دهنده به پنل همراه با آیکون‌ها، بدون مجوز اضافی.
