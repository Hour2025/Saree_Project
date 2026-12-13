import { Link, useOutletContext } from 'react-router-dom';
import {
  Wallet,
  Car,
  Route,
  Clock,
  Plus,
  ScanLine,
  ReceiptText,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/useApp';
import { driverService } from '../../services/driverService';
import { dateTime, transactionLabel } from '../../services/presentation';
import { useResource } from '../../hooks/useResource';
import RequestState from '../../components/common/RequestState';
import Notifications from '../../components/Notifications';
import { StatusBadge } from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';

async function loadDashboard(signal) {
  return Promise.all([
    driverService.wallet(signal),
    driverService.vehicles(signal),
    driverService.transactions(signal),
  ]);
}

export default function DriverDashboardPage() {
  const { currentUser } = useApp();
  const { notifications } = useOutletContext();
  const resource = useResource(loadDashboard);
  if (!resource.data) return <RequestState resource={resource} />;

  const [{ balance: walletBalance }, driverVehicles, driverTransactions] = resource.data;
  const passages = driverTransactions.filter((item) => item.transaction_type === 'TOLL_PAYMENT');
  const successPassages = passages.filter((t) => t.status === 'SUCCESS').length;
  const lastTxn = passages[0];

  const isLowBalance = walletBalance < 50;
  const balancePercent = Math.min(100, Math.max(8, Math.round((walletBalance / 500) * 100)));
  const estPassages = Math.floor(walletBalance / 20);
  const primaryVehicle = driverVehicles[0];

  return (
    <div className="space-y-6 text-white">
      <style>{`
        .dash-glass {
          background: linear-gradient(145deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 100%);
          backdrop-filter: blur(26px) saturate(160%);
          -webkit-backdrop-filter: blur(26px) saturate(160%);
          border: 1px solid rgba(255,255,255,0.16);
          box-shadow: 0 24px 64px rgba(0,0,0,0.45), inset 0 1px 1px rgba(255,255,255,0.28);
        }
        .dash-dock-btn {
          background: rgba(255,255,255,0.07);
          border: 1px solid rgba(255,255,255,0.14);
          backdrop-filter: blur(18px);
          transition: all 0.25s ease;
        }
        .dash-dock-btn:hover {
          background: rgba(225,29,72,0.22);
          border-color: rgba(251,113,133,0.45);
          transform: translateY(-2px);
        }
      `}</style>

      {/* TOP BENTO GRID: Apple Liquid Glass Vehicle Hero + Live Telemetry Stack */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* HERO LIQUID GLASS VEHICLE CARD (Inspired by the 70% Liquid Glass & BMW Bento) */}
        <div className="xl:col-span-8 dash-glass rounded-[32px] p-6 sm:p-7 relative overflow-hidden">
          <div
            className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-35"
            style={{ background: 'radial-gradient(circle, #e11d48 0%, transparent 70%)' }}
          />

          {/* Card Header */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <p className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                <Sparkles size={14} />
                منصة سريع • بوابة السائق الذكية
              </p>
              <h1 className="text-2xl sm:text-3xl font-black text-white mt-0.5">
                أهلاً بك، {currentUser.full_name}
              </h1>
            </div>

            <span
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-extrabold border ${
                isLowBalance
                  ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                  : 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
              }`}
            >
              <ShieldCheck size={14} />
              {isLowBalance ? 'يُنصح بشحن المحفظة' : 'جاهز للعبور التلقائي'}
            </span>
          </div>

          {/* Floating Car Stage with Giant Watermark */}
          <div className="relative rounded-[24px] overflow-hidden border border-white/15 bg-gradient-to-b from-[#1a0b12] to-[#0a0a10] mb-5">
            <span
              aria-hidden="true"
              lang="en"
              className="pointer-events-none select-none absolute top-2 inset-x-0 text-center text-5xl sm:text-7xl font-black tracking-[0.16em] text-white/[0.11] z-0"
            >
              {isLowBalance ? 'TOP UP' : 'ALL GOOD'}
            </span>

            <img
              src="/hero-car.jpg"
              alt="مركبة السائق"
              className="relative z-10 w-full h-52 sm:h-64 object-cover object-center"
            />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 via-black/30 to-transparent z-10" />

            {/* Floating Glass Pill on Car */}
            <div className="absolute bottom-3.5 inset-x-4 z-20 flex flex-wrap items-center justify-between gap-2">
              <div className="px-3.5 py-2 rounded-2xl bg-black/45 backdrop-blur-xl border border-white/20 text-xs">
                <span className="text-white/60 block text-[10px]">المركبة الأساسية</span>
                <strong className="text-white font-extrabold">
                  {primaryVehicle
                    ? `${primaryVehicle.plate_number || primaryVehicle.plate_text || 'لوحة مسجلة'}`
                    : `${driverVehicles.length} سيارة مسجلة`}
                </strong>
              </div>

              <Link
                to="/driver/ai-scan"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-l from-rose-600 to-red-600 text-white text-xs font-extrabold shadow-[0_8px_24px_rgba(225,29,72,0.45)] hover:brightness-110 transition"
              >
                <ScanLine size={15} />
                فحص اللوحة بالـ AI
              </Link>
            </div>
          </div>

          {/* Liquid Glass Wallet Bar (70% / 244 km Style) */}
          <div className="relative z-10 rounded-2xl p-4 bg-white/[0.06] border border-white/15 mb-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <span className="flex items-center gap-2 text-xs font-bold text-white/80">
                <Wallet size={16} className="text-rose-400" />
                رصيد المحفظة الرقمية
              </span>
              <div className="flex items-baseline gap-2">
                <strong className="text-xl sm:text-2xl font-black text-white">
                  {walletBalance.toLocaleString('ar-EG')} ج.م
                </strong>
                <span className="text-xs font-semibold text-white/55">
                  / ~{estPassages} عبور ملاكي
                </span>
              </div>
            </div>

            <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  isLowBalance
                    ? 'bg-gradient-to-l from-amber-500 to-orange-400'
                    : 'bg-gradient-to-l from-rose-500 via-red-400 to-amber-300'
                }`}
                style={{ width: `${balancePercent}%` }}
              />
            </div>
          </div>

          {/* 4-Button Liquid Glass Action Dock (Directly Inspired by the 4 Glass Icons in 70% Reference) */}
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Link to="/driver/wallet" className="dash-dock-btn rounded-2xl p-3.5 flex flex-col items-center gap-1.5 text-center">
              <Wallet size={20} className="text-rose-300" />
              <span className="text-xs font-bold text-white">شحن المحفظة</span>
            </Link>

            <Link to="/driver/ai-scan" className="dash-dock-btn rounded-2xl p-3.5 flex flex-col items-center gap-1.5 text-center">
              <ScanLine size={20} className="text-amber-300" />
              <span className="text-xs font-bold text-white">فحص AI</span>
            </Link>

            <Link to="/driver/vehicles" className="dash-dock-btn rounded-2xl p-3.5 flex flex-col items-center gap-1.5 text-center">
              <Plus size={20} className="text-emerald-300" />
              <span className="text-xs font-bold text-white">إضافة سيارة</span>
            </Link>

            <Link to="/driver/transactions" className="dash-dock-btn rounded-2xl p-3.5 flex flex-col items-center gap-1.5 text-center">
              <ReceiptText size={20} className="text-sky-300" />
              <span className="text-xs font-bold text-white">سجل العبور</span>
            </Link>
          </div>
        </div>

        {/* RIGHT BENTO TELEMETRY COLUMN */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          <div className="dash-glass rounded-[26px] p-5 flex items-center justify-between flex-1">
            <div>
              <p className="text-xs font-bold text-white/60">السيارات المسجلة</p>
              <p className="text-3xl font-black text-white mt-1">{driverVehicles.length}</p>
              <p className="text-xs text-white/50 mt-1">مركبات مربوطة بحسابك</p>
            </div>
            <div className="w-13 h-13 rounded-2xl bg-rose-500/20 border border-rose-400/35 text-rose-300 flex items-center justify-center">
              <Car size={24} />
            </div>
          </div>

          <div className="dash-glass rounded-[26px] p-5 flex items-center justify-between flex-1">
            <div>
              <p className="text-xs font-bold text-white/60">محاولات دفع العبور</p>
              <p className="text-3xl font-black text-white mt-1">{passages.length}</p>
              <p className="text-xs text-emerald-300/90 mt-1">{successPassages} عملية ناجحة</p>
            </div>
            <div className="w-13 h-13 rounded-2xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 flex items-center justify-center">
              <Route size={24} />
            </div>
          </div>

          <div className="dash-glass rounded-[26px] p-5 flex items-center justify-between flex-1">
            <div className="min-w-0">
              <p className="text-xs font-bold text-white/60">آخر معاملة عبور</p>
              <p className="text-3xl font-black text-white mt-1">
                {lastTxn ? `${lastTxn.amount} ج.م` : '—'}
              </p>
              <p className="text-xs text-white/50 mt-1 truncate">
                {lastTxn ? dateTime(lastTxn.created_at) : 'لا توجد رحلات بعد'}
              </p>
            </div>
            <div className="w-13 h-13 rounded-2xl bg-amber-500/20 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
              <Clock size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM BENTO ROW: Recent Transactions & Notifications */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent Transactions Glass Card */}
        <div className="xl:col-span-2 dash-glass rounded-[28px] overflow-hidden">
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-white">أحدث المعاملات</h2>
              <p className="text-xs text-white/55">آخر 5 حركات شحن وعبور</p>
            </div>
            <Link
              to="/driver/transactions"
              className="inline-flex items-center gap-1 text-xs font-bold text-rose-300 hover:text-rose-200"
            >
              عرض الكل
              <ArrowLeft size={14} />
            </Link>
          </div>

          {driverTransactions.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="لا توجد معاملات بعد"
                description="ستظهر هنا حركات الشحن وسداد الرسوم."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-white/[0.04] text-white/55 text-xs border-b border-white/10">
                  <tr>
                    <th className="py-3 px-5 font-semibold">رقم المعاملة</th>
                    <th className="py-3 px-5 font-semibold">النوع</th>
                    <th className="py-3 px-5 font-semibold">المبلغ</th>
                    <th className="py-3 px-5 font-semibold">التوقيت</th>
                    <th className="py-3 px-5 font-semibold">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {driverTransactions.slice(0, 5).map((txn) => (
                    <tr key={txn.id} className="hover:bg-white/[0.04] transition-colors">
                      <td className="py-3.5 px-5 whitespace-nowrap text-white/75">#{txn.id}</td>
                      <td className="py-3.5 px-5 text-white font-semibold">{transactionLabel(txn)}</td>
                      <td className="py-3.5 px-5 font-black text-rose-300 whitespace-nowrap">
                        {txn.amount} ج.م
                      </td>
                      <td className="py-3.5 px-5 text-xs text-white/55 whitespace-nowrap">
                        {dateTime(txn.created_at)}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <StatusBadge status={txn.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Notifications Panel */}
        <div className="rounded-[28px] overflow-hidden border border-white/15 bg-white/95 text-slate-900 backdrop-blur-xl shadow-2xl">
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/80">
            <h2 className="text-base font-extrabold text-slate-900">التنبيهات والإشعارات</h2>
          </div>
          <Notifications resource={notifications} />
        </div>
      </div>
    </div>
  );
}