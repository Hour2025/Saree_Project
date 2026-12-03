# Saree' (سريع) — Intelligent Highway Payment System

مشروع تخرج مصري يربط قراءة لوحة السيارة بقرار عبور يمكن تتبّعه. يرفع السائق صورة عند بوابة محددة، ويطابق النظام اللوحة بسيارة مسجلة، ثم يخصم تعريفة نوعها من المحفظة. عند انخفاض الثقة تُحال القراءة إلى مسؤول يراجع الصورة قبل التحصيل.

| المكوّن | التقنية والدور |
| --- | --- |
| بوابتا السائق والإدارة | واجهة React عربية من اليمين إلى اليسار، مبنية باستخدام Vite وTailwind CSS v4. تعرض المحافظ والسيارات والقراءات والمراجعات والتقارير. |
| الخدمة والبيانات | FastAPI وSQLAlchemy مع JWT وSQLite WAL. تُحفظ نتيجة العبور والخصم والمعاملة والإشعار معًا، مع منع تكرار الرسم لنفس المركبة والبوابة خلال خمس دقائق افتراضيًا. |
| التعرّف على اللوحات | كاشف OpenCV ومحرك EasyOCR عربي/إنجليزي، مع دعم أوزان YOLO المحلية. عند التحقق كان ملف الأوزان المدرّبة `plate_detector.pt` قيد التوفير. |
| نتيجة العبور | `OPEN` بعد دفع ناجح، أو `CLOSED` مع سبب الإغلاق، أو `PENDING_REVIEW` حتى يراجع المسؤول القراءة. |

## Quick start على Windows

افتح نافذتي PowerShell من جذر المشروع. تحتاج إلى Python مع `venv` وNode.js متوافق مع Vite (مثل 22.12 أو أحدث). ينشئ الخادم الجداول والبيانات التجريبية الناقصة عند التشغيل.

**النافذة الأولى — FastAPI.** في نسخة جديدة أنشئ البيئة الافتراضية. إذا كانت `backend/venv` جاهزة، ابدأ مباشرة بخطوة تثبيت المتطلبات. يتيح EasyOCR الفحص الفعلي وقد يحتاج إلى تنزيل النماذج عند أول قراءة.

```powershell
cd backend
py -3.11 -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe -m pip install numpy opencv-python-headless easyocr
if (!(Test-Path .env)) { Copy-Item .env.example .env }
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

للعرض المحلي اضبط `APP_ENV=development` في `backend/.env`. تشرح تعليمات التثبيت ضبط `SECRET_KEY` واستخدام Python 3.13، وهو الإصدار الذي اجتاز اختبارات الخلفية. [دليل التثبيت](docs/INSTALLATION.md)

**النافذة الثانية — React.**

```powershell
cd frontend
npm.cmd ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd run dev -- --host localhost --port 5173 --strictPort
```

تستخدم الواجهة `VITE_API_URL=http://127.0.0.1:8000`. افتح [الصفحة الرئيسية](http://localhost:5173) · [حالة الخدمة](http://127.0.0.1:8000/api/health) · [Swagger UI](http://127.0.0.1:8000/docs).

## حسابات العرض المحلية

| الدور | البريد الإلكتروني | كلمة المرور | الصفحة بعد الدخول |
| --- | --- | --- | --- |
| السائق | `driver@saree.eg` | `Driver@1234` | `/driver` |
| مسؤول النظام | `admin@saree.eg` | `Admin@1234` | `/admin` |

تعمل بيانات الدخول المنشورة في وضعَي `development` و`test`. يبدأ السائق التجريبي على قاعدة جديدة برصيد **250 ج.م** وسيارتين. وتبلغ تعريفة عبور السيارة الملاكي في بيانات العرض **20 ج.م**. يحتفظ النظام بالرصيد الموجود عند إعادة التشغيل.

## التحقق النهائي

بتاريخ 4 ديسمبر 2026 نجح **30/30** اختبارًا للخلفية، واجتاز `npm run lint` فحص الواجهة من دون أخطاء، واكتمل `npm run build` بنجاح. في تقييم OpenCV على 15 صورة، طابق موضع اللوحة المرجع في 5 صور عند `IoU ≥ 0.50`. أعاد EasyOCR نصًا في 8 صور. قياس دقة قراءة نص اللوحة المصرية كاملةً يحتاج مجموعة اختبار ذات نصوص مرجعية. [تقرير الاختبارات](docs/TESTING_REPORT.md) · [منهجية ونتائج ANPR](docs/AI_MODEL_DOCUMENTATION.md)

## دليل وثائق المشروع

| الملف | ما الذي ستجده؟ |
| --- | --- |
| [INSTALLATION.md](docs/INSTALLATION.md) | تشغيل الخادمين وإعداد البيئة على Windows |
| [SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md) | حدود المكوّنات ومسار الصورة وقرار الدفع في مخطط Mermaid |
| [DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) | قاموس الجداول العشرة والعلاقات وWAL وتطبيع اللوحات |
| [API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) | العمليات الـ38، المدخلات والنتائج وصلاحيات كل مسار |
| [AI_MODEL_DOCUMENTATION.md](docs/AI_MODEL_DOCUMENTATION.md) | خطوات التعرّف ونتائج القياس وتركيب أوزان YOLO |
| [TESTING_REPORT.md](docs/TESTING_REPORT.md) | تغطية اختبارات الدفع والمراجعة والصلاحيات ونتائج فحوص الواجهة |
| [USER_GUIDE.md](docs/USER_GUIDE.md) | استخدام بوابتي السائق والإدارة باللغة العربية |
| [DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) | قائمة ما قبل العرض وسيناريو حي ينتهي بمطابقة الرصيد وتصدير CSV |
| [train_yolo_colab.py](docs/train_yolo_colab.py) | سكربت تدريب كاشف اللوحة على Colab وتصدير أفضل أوزانه |
