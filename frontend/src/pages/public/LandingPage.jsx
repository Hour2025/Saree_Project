import { Link } from 'react-router-dom';
import {
  Camera,
  ScanLine,
  Wallet,
  ShieldCheck,
  Zap,
  Clock,
  Eye,
  Car,
  Bus,
  Truck,
  ArrowLeft,
} from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';

const steps = [
  {
    icon: Camera,
    title: '1. التقاط صورة السيارة',
    desc: 'كاميرا البوابة بتلتقط صورة العربية لحظة وصولها بدون ما السواق يقف أو يدفع كاش.',
  },
  {
    icon: ScanLine,
    title: '2. قراءة اللوحة بالذكاء الاصطناعي',
    desc: 'محرك الرؤية الحاسوبية بيحدد اللوحة المصرية ويقرأ الحروف والأرقام تلقائياً مع حساب نسبة الثقة.',
  },
  {
    icon: Wallet,
    title: '3. الخصم من المحفظة الرقمية',
    desc: 'النظام بيتعرف على صاحب العربية ونوعها ويخصم رسوم الكارتة المناسبة أوتوماتيك.',
  },
  {
    icon: ShieldCheck,
    title: '4. فتح البوابة أو المراجعة',
    desc: 'لو الدفع تم بنجاح البوابة بتفتح فوراً، ولو قراءة اللوحة مش واضحة بتتحول لمراجعة الأدمن.',
  },
];

const features = [
  {
    icon: Zap,
    title: 'بدون شرائح RFID مكلفة',
    desc: 'بيعتمد بالكامل على الكاميرات والذكاء الاصطناعي للتعرف على اللوحات المصرية بدون أجهزة إضافية في العربية.',
  },
  {
    icon: Clock,
    title: 'وداعاً لزحمة البوابات',
    desc: 'تقليل وقت الانتظار على بوابات الطرق السريعة ومنع التكدس المروري في أوقات الذروة.',
  },
  {
    icon: Eye,
    title: 'إشراف بشري للحالات غير المؤكدة',
    desc: 'لو اللوحة مطموسة أو الإضاءة ضعيفة، النظام مبيخصمش بالغلط وبيحول الحالة لمراجعة المشرف.',
  },
  {
    icon: ShieldCheck,
    title: 'حماية من الخصم المكرر',
    desc: 'منع خصم الرسوم مرتين لنفس العربية عند مرورها من نفس البوابة مع سجل معاملات كامل وشفاف.',
  },
];

const vehiclePricing = [
  {
    icon: Car,
    type: 'سيارة ملاكي',
    en: 'Sedan / Private Car',
    fee: '20 ج.م',
    note: 'التعريفة القياسية للملاكي',
  },
  {
    icon: Bus,
    type: 'ميكروباص / ميني باص',
    en: 'Microbus / Van',
    fee: '30 ج.م',
    note: 'مركبات نقل الركاب',
  },
  {
    icon: Truck,
    type: 'نقل خفيف / ربع ونص نقل',
    en: 'Light / Pickup Truck',
    fee: '40 ج.م',
    note: 'سيارات البضائع المتوسطة',
  },
  {
    icon: Truck,
    type: 'نقل ثقيل / تريلا',
    en: 'Heavy Truck / Trailer',
    fee: '75 ج.م',
    note: 'شاحنات النقل الثقيل',
  },
];

export default function LandingPage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-bl from-slate-950 via-blue-950 to-slate-900 text-white py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <Badge variant="info" className="bg-blue-500/15 text-blue-200 border-blue-400/30">
              ذكاء اصطناعي + رؤية حاسوبية للوحات المصرية
            </Badge>

            <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight">
              عدّي من بوابات الطرق السريعة{' '}
              <span className="text-blue-400">من غير ما تقف</span>
            </h1>

            <p className="text-lg text-slate-300 leading-relaxed">
              منصة <strong>سريع (Saree&apos;)</strong> بتستخدم الذكاء الاصطناعي للتعرف التلقائي
              على لوحات السيارات المصرية وخصم رسوم الكارتة أوتوماتيك من محفظتك الرقمية حسب نوع
              عربيتك، بأمان وسرعة وشفافية كاملة.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/register">
                <Button variant="primary" size="lg">
                  <span>ابدأ كسائق الآن</span>
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <Link to="/login">
                <Button
                  variant="outline"
                  size="lg"
                  className="bg-white/10 text-white border-white/20 hover:bg-white/20"
                >
                  تسجيل الدخول
                </Button>
              </Link>
            </div>
          </div>

          {/* بطاقة محاكاة بصرية للبوابة */}
          <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <span className="text-sm font-semibold text-slate-300">
                محاكاة بوابة طريق مصر - إسكندرية الصحراوي
              </span>
              <Badge variant="success">البوابة مفتوحة OPEN</Badge>
            </div>

            <div className="bg-white text-slate-900 rounded-2xl p-5 flex items-center justify-between shadow-inner">
              <div>
                <p className="text-xs text-slate-500 font-semibold">اللوحة المكتشفة (ANPR)</p>
                <p className="text-2xl font-extrabold tracking-wide mt-1">أ ب ج ١٢٣٤</p>
              </div>
              <div className="text-left">
                <p className="text-xs text-slate-500 font-semibold">نوع المركبة</p>
                <p className="text-sm font-bold text-blue-700 mt-1">سيارة ملاكي</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-slate-400 text-xs">الرسوم المخصومة</p>
                <p className="text-xl font-bold text-white mt-1">20.00 ج.م</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-slate-400 text-xs">حالة العملية</p>
                <p className="text-xl font-bold text-emerald-400 mt-1">تم الدفع بنجاح</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
            <Badge variant="info">آلية العمل</Badge>
            <h2 className="text-3xl font-extrabold text-slate-900">
              إزاي نظام سريع بيشتغل في 4 خطوات؟
            </h2>
            <p className="text-slate-600">
              من لحظة التقاط صورة العربية لحد فتح البوابة في ثواني معدودة
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="bg-slate-50 border border-slate-200 rounded-2xl p-6 hover:border-blue-300 hover:shadow-md transition-all"
                >
                  <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">{step.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
            <Badge variant="success">ليه سريع؟</Badge>
            <h2 className="text-3xl font-extrabold text-slate-900">
              مميزات مصممة خصيصاً للطرق المصرية
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="bg-white border border-slate-200 rounded-2xl p-6 flex items-start gap-4 shadow-sm"
                >
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 mb-1">{feat.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing by Vehicle Type */}
      <section id="pricing" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
            <Badge variant="warning">التسعير الذكي</Badge>
            <h2 className="text-3xl font-extrabold text-slate-900">
              تعريفة البوابات حسب نوع المركبة
            </h2>
            <p className="text-slate-600">
              مثال توضيحي لجدول الرسوم (قابلة للتعديل لكل بوابة من لوحة تحكم المدير)
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {vehiclePricing.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.type}
                  className="border border-slate-200 rounded-2xl p-6 text-center hover:border-blue-400 hover:shadow-md transition-all"
                >
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-900 text-white flex items-center justify-center mb-4">
                    <Icon className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{item.type}</h3>
                  <p className="text-xs text-slate-400 mb-4">{item.en}</p>
                  <p className="text-3xl font-extrabold text-blue-600 mb-2">{item.fee}</p>
                  <p className="text-xs text-slate-500">{item.note}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}