# Saree' (سريع) — Intelligent Highway Payment System

نظام دفع إلكتروني ذكي لبوابات الطرق السريعة والمواقف باستخدام الذكاء الاصطناعي والتعرف التلقائي على لوحات السيارات المصرية (ANPR).

## المكونات الرئيسية
- **Frontend:** React + Vite + Tailwind CSS (واجهة عربية بالكامل RTL).
- **Backend:** Python + FastAPI + SQLAlchemy.
- **Database:** SQLite.
- **AI Engine:** OpenCV + EasyOCR (معالجة الصور واستخراج أرقام اللوحات المصرية).

## حالة المشروع
قيد التطوير خطوة بخطوة (Graduation Project).

## تشغيل محرك اللوحات

يقبل `POST /api/recognition/upload` صورة في حقل `file` ومعرّف البوابة في `toll_location_id` مع رمز دخول المستخدم. يعالج المحرك الصورة، ويحفظ قصاصة اللوحة وصورة توضح موضعها. يمكن عرض الملفات بالمسارات التي يعيدها الطلب تحت `/api/media/` باستخدام صلاحيات صاحب السجل أو المسؤول.

تذهب القراءة الفارغة أو الجزئية أو التي تقل ثقتها عن `0.80` إلى المراجعة اليدوية دون خصم. تمر القراءة المقبولة عبر مطابقة المركبة وقواعد تحصيل الرسوم. عند استخدام YOLO، يؤخذ الأقل من ثقة الكاشف وثقة OCR. عند استخدام كاشف OpenCV، تأتي درجة الثقة من OCR وحده.

لتشغيل الاختبارات والتقييم من مجلد `backend` على Windows:

```powershell
.\venv\Scripts\python.exe -m pytest tests -v
.\venv\Scripts\python.exe scripts/evaluate_ai.py
.\venv\Scripts\python.exe scripts/evaluate_ai.py --labels-dir 'E:\detection_dataset\test\labels'
```

يقيس التقييم زمن المحرك بما فيه تهيئة النموذج عند أول قراءة. يحسب متوسط الثقة على جميع الصور، بما فيها القراءات الفارغة ذات الثقة صفر. يضيف الخيار `--labels-dir` فحص التداخل بين موضع اللوحة المكتشف وصندوق YOLO المرجعي. تُكتب صور التقييم في مجلد مؤقت ولا ينشئ التقييم معاملات مالية.

للتدريب على Colab واستخراج `plate_detector.pt`، اتبع أوامر [سكربت التدريب](docs/train_yolo_colab.py). يحمّل المحرك الأوزان المحلية من `backend/app/ai/weights/plate_detector.pt` عند توفر مكتبة Ultralytics. يستخدم OpenCV عند غياب الأوزان.
