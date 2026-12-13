import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BusFront,
  Camera,
  CarFront,
  Check,
  CheckCheck,
  ChevronDown,
  Eye,
  Fingerprint,
  MapPin,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Truck,
  Wallet,
  Waypoints,
} from 'lucide-react';
import { driverService } from '../../services/driverService';
import { vehicleTypes } from '../../services/presentation';
import { useResource } from '../../hooks/useResource';
import RequestState from '../../components/common/RequestState';

const vehicles = [
  { id: 'sedan', name: 'ملاكي', fee: 20, band: '#2161ad', letters: 'أ ب ج', digits: '١٢٣٤', icon: CarFront },
  { id: 'microbus', name: 'ميكروباص', fee: 30, band: '#ae480c', letters: 'س ص ع', digits: '٥٦٧٨', icon: BusFront },
  { id: 'light_truck', name: 'نقل خفيف', fee: 40, band: '#ae303d', letters: 'م ن هـ', digits: '٢٤٦٨', icon: Truck },
  { id: 'heavy_truck', name: 'تريلا', fee: 75, band: '#ae303d', letters: 'د ر ط', digits: '٣٥٧٩', icon: Truck },
];

const steps = [
  [Camera, 'التقاط الصورة', 'تلتقط كاميرا البوابة صورة المركبة تلقائياً عند الاقتراب.'],
  [ScanLine, 'قراءة اللوحة بالـ AI', 'يتعرّف نموذج الرؤية الحاسوبية على حروف وأرقام اللوحة المصرية.'],
  [Wallet, 'خصم ذكي فوري', 'تُحسب التعريفة حسب فئة المركبة وتُخصم تلقائياً من المحفظة.'],
  [ShieldCheck, 'عبور سلس أو مراجعة', 'تفتح البوابة فور السداد، وتُحال القراءة غير المؤكدة للمشرف.'],
];

const features = [
  [Fingerprint, 'لوحتك هي هويتك على الطريق', 'تعرّف تلقائي على اللوحات المصرية بدون ملصقات أو شرائح داخل السيارة.'],
  [Wallet, 'محفظة لكل رحلاتك', 'تابع رصيدك ورسوم عبورك وسجل رحلاتك في مكان واحد لحظياً.'],
  [CheckCheck, 'حماية من تكرار الخصم', 'يربط النظام كل عملية دفع بواقعة عبور واحدة لضمان الدقة الكاملة.'],
  [Eye, 'مراجعة بشرية ذكية', 'يراجع المشرف الصورة حين تنخفض ثقة القراءة قبل اعتماد الرسوم.'],
];

function GateSimulator() {
  const [vehicle, select] = useState(vehicles[0]);
  return (
    <section
      id="simulator"
      className="relative rounded-[28px] p-6 sm:p-7 border border-white/15 bg-white/[0.05] backdrop-blur-2xl shadow-[0_24px_80px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.22)]"
      aria-label="محاكي بوابة العبور"
    >
      <header className="flex items-center justify-between gap-3 mb-5">
        <h2 className="flex items-center gap-2.5 text-lg font-extrabold text-white">
          <span className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/30 text-rose-300 flex items-center justify-center">
            <ScanLine size={19} />
          </span>
          محاكي بوابة العبور الذكية
        </h2>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/10 border border-white/15 text-rose-200">
          معاينة تفاعلية
        </span>
      </header>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5" role="group" aria-label="فئة المركبة">
        {vehicles.map((item) => {
          const active = item === vehicle;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => select(item)}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl text-xs font-bold transition-all cursor-pointer border ${
                active
                  ? 'bg-gradient-to-l from-rose-600 to-red-600 text-white border-rose-400/50 shadow-[0_8px_24px_rgba(225,29,72,0.45)]'
                  : 'bg-white/[0.05] text-white/75 border-white/10 hover:bg-white/10 hover:text-white'
              }`}
            >
              <item.icon size={16} />
              {item.name}
            </button>
          );
        })}
      </div>

      <div className="scan-field rounded-2xl border border-white/10 bg-black/40 p-5 mb-5">
        <div className="plate-frame" key={vehicle.id}>
          <div className="egypt-plate">
            <div className="plate-band" style={{ backgroundColor: vehicle.band }}>
              <span>مصر</span>
              <span lang="en">EGYPT</span>
            </div>
            <div className="plate-id">
              <b>{vehicle.letters}</b>
              <b>{vehicle.digits}</b>
            </div>
          </div>
          <div className="scan-beam" aria-hidden="true" />
        </div>
      </div>

      <div
        key={vehicle.id + '-result'}
        className="grid grid-cols-3 gap-3 items-center rounded-2xl p-4 bg-white/[0.06] border border-white/15"
        aria-live="polite"
      >
        <div>
          <span className="block text-[11px] text-white/60 mb-0.5">رسم العبور</span>
          <strong className="text-xl font-black text-white">
            {vehicle.fee} <small className="text-xs font-bold text-rose-300">ج.م</small>
          </strong>
        </div>
        <div>
          <span className="block text-[11px] text-white/60 mb-0.5">ثقة القراءة</span>
          <b dir="ltr" className="text-base font-extrabold text-emerald-300">
            94%
          </b>
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div className="h-full w-[94%] rounded-full bg-gradient-to-l from-emerald-400 to-teal-300" />
          </div>
        </div>
        <div className="text-left">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-xs font-extrabold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            البوابة مفتوحة
          </span>
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  const tolls = useResource(driverService.tolls);
  const [gateId, setGateId] = useState(null);
  const gate = tolls.data?.find((item) => item.id === gateId) || tolls.data?.[0];
  const fees = tolls.error ? vehicles.map((v) => ({ vehicle_type: v.id, amount: v.fee })) : gate?.fees;

  return (
    <section id="pricing" className="max-w-6xl mx-auto px-5 py-16">
      <div className="text-center mb-10">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold bg-rose-500/15 border border-rose-400/30 text-rose-300 mb-3">
          التعريفة الرسمية
        </span>
        <h2 className="text-3xl sm:text-4xl font-black text-white">بوابات العبور والتعريفة</h2>
      </div>

      <RequestState resource={tolls} />
      {tolls.error && (
        <p className="mb-5 text-center text-sm text-white/60">
          التعريفات القياسية معروضة لحين عودة الاتصال بالبوابات.
        </p>
      )}
      {tolls.data?.length === 0 && <p className="text-center text-white/60">لا توجد بوابات نشطة حاليًا.</p>}

      {gate && (
        <div className="flex flex-wrap justify-center gap-2.5 mb-7" role="group" aria-label="اختر بوابة العبور">
          {tolls.data.map((item) => (
            <button
              key={item.id}
              aria-pressed={item.id === gate.id}
              onClick={() => setGateId(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-bold transition-all cursor-pointer border ${
                item.id === gate.id
                  ? 'bg-rose-600 text-white border-rose-400/50 shadow-[0_8px_24px_rgba(225,29,72,0.4)]'
                  : 'bg-white/[0.05] text-white/75 border-white/15 hover:bg-white/10'
              }`}
            >
              <MapPin size={15} />
              {item.name}
            </button>
          ))}
        </div>
      )}

      {fees?.length > 0 && (
        <div className="rounded-[26px] overflow-hidden border border-white/15 bg-white/[0.04] backdrop-blur-2xl shadow-2xl">
          <table className="w-full text-right">
            <caption className="sr-only">رسوم العبور · {gate?.name || 'التعريفة القياسية'}</caption>
            <thead className="bg-white/[0.06] text-white/70 text-xs border-b border-white/10">
              <tr>
                <th scope="col" className="py-4 px-6 font-bold">نوع العربية</th>
                <th scope="col" className="py-4 px-6 font-bold text-left">رسم العبور</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {fees.map((fee) => {
                const vehicle = vehicles.find((v) => v.id === fee.vehicle_type);
                const Icon = vehicle?.icon || Truck;
                return (
                  <tr key={fee.vehicle_type} className="hover:bg-white/[0.04] transition-colors">
                    <th scope="row" className="py-4 px-6 font-bold text-white">
                      <span className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-400/25 text-rose-300 flex items-center justify-center">
                          <Icon size={18} />
                        </span>
                        {vehicle?.name || vehicleTypes[fee.vehicle_type] || fee.vehicle_type}
                      </span>
                    </th>
                    <td className="py-4 px-6 text-left font-black text-lg text-rose-300">
                      {fee.amount} ج.م
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#07070c] text-white overflow-x-hidden">
      <style>{`
        @keyframes sareeFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
        @keyframes sareeFadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .saree-float { animation: sareeFloat 5s ease-in-out infinite; }
        .saree-fade-up { animation: sareeFadeUp 0.75s cubic-bezier(.16,1,.3,1) both; }
        .liquid-glass {
          background: linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.03) 100%);
          backdrop-filter: blur(26px) saturate(160%);
          -webkit-backdrop-filter: blur(26px) saturate(160%);
          border: 1px solid rgba(255,255,255,0.2);
          box-shadow: 0 28px 80px rgba(0,0,0,0.6), inset 0 1px 1px rgba(255,255,255,0.35), inset 0 -1px 1px rgba(255,255,255,0.06);
        }
      `}</style>

      {/* FIRST-FOLD ONBOARDING WELCOME SCREEN (Zero Login Form Clutter) */}
      <section className="relative min-h-[calc(100vh-74px)] flex flex-col justify-center py-10 px-5 overflow-hidden">
        {/* Ambient Crimson + Obsidian Glow */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 65% 55% at 50% 35%, rgba(225,29,72,0.28), transparent 65%), radial-gradient(ellipse 45% 40% at 15% 80%, rgba(249,115,22,0.16), transparent 60%), radial-gradient(ellipse 40% 40% at 85% 20%, rgba(159,18,57,0.22), transparent 60%)',
          }}
        />

        <div className="relative z-10 max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Right Column (RTL): Clean Onboarding Welcome */}
          <div className="lg:col-span-5 space-y-6 text-right saree-fade-up">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full liquid-glass text-xs font-bold text-rose-200">
              <Sparkles size={14} className="text-rose-400" />
              الجيل الجديد للدفع الذكي على الطرق المصرية
            </div>

            <h1 className="text-4xl sm:text-5xl xl:text-6xl font-black leading-[1.15] tracking-tight">
              عدّي البوابة
              <span className="block bg-gradient-to-l from-rose-400 via-red-400 to-amber-300 bg-clip-text text-transparent mt-1">
                من غير ما تقف.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-white/75 leading-relaxed max-w-lg">
              لوحتك المصرية هي مفتاح عبورك. نظام <strong className="text-white">سريع</strong> يتعرّف على عربيتك
              بالذكاء الاصطناعي ويخصم رسوم الطريق تلقائياً من محفظتك في أجزاء من الثانية.
            </p>

            {/* Onboarding CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to="/register"
                className="inline-flex items-center gap-2.5 px-7 py-4 rounded-2xl font-extrabold text-base text-white bg-gradient-to-l from-rose-600 via-red-600 to-rose-500 shadow-[0_14px_38px_rgba(225,29,72,0.5)] hover:shadow-[0_18px_48px_rgba(225,29,72,0.7)] hover:-translate-y-0.5 transition-all"
              >
                <span>ابدأ الآن</span>
                <ArrowLeft size={19} />
              </Link>

              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl font-bold text-sm text-white/90 liquid-glass hover:bg-white/15 hover:-translate-y-0.5 transition-all"
              >
                لديك حساب؟ تسجيل الدخول
              </Link>
            </div>

            <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs font-semibold text-white/65">
              {['بدون شريحة في العربية', 'خصم آمن مرة واحدة', 'مراجعة بشرية للصور الغامضة'].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full bg-rose-500/25 text-rose-300 flex items-center justify-center">
                    <Check size={11} />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>

          {/* Left Column (RTL): Apple Liquid Glass Floating Car Showcase */}
          <div className="lg:col-span-7 saree-fade-up" style={{ animationDelay: '0.12s' }}>
            <div className="relative rounded-[34px] p-5 sm:p-7 liquid-glass overflow-hidden">
              {/* Top Specular Status Row */}
              <div className="flex items-center justify-between text-xs font-bold text-white/80 mb-3 relative z-10">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/35 border border-white/15">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  نظام ALPR نشط الآن
                </span>
                <span lang="en" className="tracking-widest text-white/60 uppercase text-[11px]">
                  SAREE&apos; SMART GATE · EG
                </span>
              </div>

              {/* Giant Watermark Typography Behind Car (iOS Liquid Glass Style) */}
              <div className="relative rounded-[26px] overflow-hidden bg-gradient-to-b from-[#1a0b12] via-[#12070c] to-[#08080e] border border-white/15">
                <span
                  aria-hidden="true"
                  lang="en"
                  className="pointer-events-none select-none absolute top-3 inset-x-0 text-center text-6xl sm:text-8xl font-black tracking-[0.14em] text-white/[0.11] leading-none z-0"
                >
                  SAREE&apos;
                </span>

                <img
                  src="/hero-car.jpg"
                  alt="سيارة سريع الذكية"
                  className="relative z-10 w-full h-[260px] sm:h-[340px] object-cover object-center saree-float"
                />

                {/* Bottom Gradient & Floating Glass Pills */}
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/40 to-transparent z-10" />

                <div className="absolute bottom-4 inset-x-4 z-20 flex flex-wrap items-center justify-between gap-3">
                  <div className="px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20">
                    <span className="block text-[10px] text-white/70">سرعة القراءة والعبور</span>
                    <strong className="text-sm sm:text-base font-black text-white">0.14 ثانية · تلقائي</strong>
                  </div>

                  <div className="px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20">
                    <span className="block text-[10px] text-white/70">دقة التعرّف على اللوحة</span>
                    <strong className="text-sm sm:text-base font-black text-emerald-300" dir="ltr">
                      94% · ALPR E3
                    </strong>
                  </div>
                </div>
              </div>

              {/* Liquid Glass Progress & Quick Highlights Bar (Inspired by 70% Card) */}
              <div className="mt-5 rounded-2xl p-4 bg-white/[0.06] border border-white/15">
                <div className="flex items-center justify-between text-xs font-bold mb-2">
                  <span className="flex items-center gap-2 text-white/85">
                    <Waypoints size={15} className="text-rose-400" />
                    جاهزية العبور الإلكتروني
                  </span>
                  <span className="text-white font-black">
                    100% <span className="text-white/50 font-semibold">/ بدون توقف</span>
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full w-full rounded-full bg-gradient-to-l from-rose-500 via-red-400 to-amber-300" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <a
          href="#simulator-section"
          className="relative z-10 mt-10 mx-auto inline-flex items-center gap-2 text-xs font-bold text-white/60 hover:text-white transition-colors"
        >
          <span>جرّب محاكي البوابة واكتشف المميزات</span>
          <ChevronDown size={16} className="animate-bounce" />
        </a>
      </section>

      {/* INTERACTIVE GATE SIMULATOR SECTION */}
      <section id="simulator-section" className="max-w-4xl mx-auto px-5 py-12">
        <GateSimulator />
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-5 py-16">
        <div className="text-center mb-10">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold bg-rose-500/15 border border-rose-400/30 text-rose-300 mb-3">
            رحلة العبور
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-white">كيف يعمل سريع؟</h2>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map(([Icon, title, desc], index) => (
            <li
              key={title}
              className="rounded-[24px] p-6 liquid-glass hover:-translate-y-1 transition-transform"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-400/30 text-rose-300 flex items-center justify-center">
                  <Icon size={22} />
                </div>
                <span className="text-2xl font-black text-white/20">0{index + 1}</span>
              </div>
              <h3 className="text-lg font-extrabold text-white mb-2">{title}</h3>
              <p className="text-sm text-white/65 leading-relaxed">{desc}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* FEATURES */}
      <section id="features" className="max-w-6xl mx-auto px-5 py-12">
        <div className="text-center mb-10">
          <h2 className="text-3xl sm:text-4xl font-black text-white">ليه تختار سريع؟</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {features.map(([Icon, title, desc]) => (
            <article
              key={title}
              className="rounded-[26px] p-6 liquid-glass flex items-start gap-4 hover:border-rose-400/35 transition-all"
            >
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500/25 to-amber-500/15 border border-white/15 text-rose-300 flex items-center justify-center shrink-0">
                <Icon size={22} />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-white mb-1.5">{title}</h3>
                <p className="text-sm text-white/70 leading-relaxed">{desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* LIVE PRICING */}
      <Pricing />
    </div>
  );
}