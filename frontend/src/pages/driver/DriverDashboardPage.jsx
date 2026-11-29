import { Link } from 'react-router-dom';
import {
  Wallet,
  Car,
  Route,
  Clock,
  Plus,
  ScanLine,
  ReceiptText,
  Bell,
  CheckCheck,
  ArrowLeft,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { PlateChip, StatusBadge } from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';

export default function DriverDashboardPage() {
  const {
    currentUser,
    driverVehicles,
    walletBalance,
    transactions,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useApp();

  const driverTransactions = transactions.filter(
    (t) => t.ownerId === currentUser.id || driverVehicles.some((v) => v.plateNumber === t.plateNumber)
  );
  const lastTxn = driverTransactions[0];
  const driverNotifications = notifications.filter((n) => n.role === 'driver');
  const unreadCount = driverNotifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-l from-slate-950 via-blue-950 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-blue-300">
            لوحة تحكم السائق • منصة سريع للدفع الذكي
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            أهلاً بك، {currentUser.name}
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            تابع رصيد محفظتك، أضف سياراتك بلوحاتها المصرية، وجرّب محاكاة مرور البوابة بالذكاء الاصطناعي لحظياً.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link to="/driver/wallet">
            <Button variant="primary" size="md">
              <Wallet className="w-4 h-4" />
              <span>شحن المحفظة</span>
            </Button>
          </Link>
          <Link to="/driver/ai-scan">
            <Button
              variant="outline"
              size="md"
              className="bg-white/10 text-white border-white/20 hover:bg-white/20"
            >
              <ScanLine className="w-4 h-4" />
              <span>تجربة فحص AI</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="رصيد المحفظة الحالي"
          value={`${walletBalance.toLocaleString('ar-EG')} ج.م`}
          subtitle={walletBalance < 50 ? 'الرصيد منخفض — يُنصح بالشحن' : 'جاهز للعبور التلقائي'}
          icon={Wallet}
          accent={walletBalance < 50 ? 'amber' : 'emerald'}
          trend={walletBalance < 50 ? 'رصيد منخفض' : 'نشط'}
          trendDirection={walletBalance < 50 ? 'down' : 'up'}
        />

        <StatCard
          title="السيارات المسجلة"
          value={driverVehicles.length}
          subtitle="مركبات مربوطة بحسابك"
          icon={Car}
          accent="blue"
        />

        <StatCard
          title="إجمالي الرحلات والعبور"
          value={driverTransactions.length}
          subtitle={`${driverTransactions.filter((t) => t.status === 'SUCCESS').length} عملية ناجحة`}
          icon={Route}
          accent="slate"
        />

        <StatCard
          title="آخر عملية عبور"
          value={lastTxn ? `${lastTxn.fee} ج.م` : '—'}
          subtitle={lastTxn ? lastTxn.tollGate : 'لا توجد رحلات بعد'}
          icon={Clock}
          accent={lastTxn?.status === 'FAILED' ? 'red' : 'blue'}
        />
      </div>

      {/* Quick Actions */}
      <Card title="إجراءات سريعة" subtitle="وصول مباشر لأهم خدمات السائق">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Link
            to="/driver/vehicles"
            className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50/60 hover:border-blue-300 transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">إضافة سيارة</p>
                <p className="text-xs text-slate-500">ربط لوحة مصرية جديدة</p>
              </div>
            </div>
            <ArrowLeft className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            to="/driver/wallet"
            className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-emerald-50/60 hover:border-emerald-300 transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">شحن المحفظة</p>
                <p className="text-xs text-slate-500">إضافة رصيد فوري</p>
              </div>
            </div>
            <ArrowLeft className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            to="/driver/ai-scan"
            className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50/60 hover:border-blue-300 transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                <ScanLine className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">محاكاة بوابة AI</p>
                <p className="text-xs text-slate-500">اختبر قراءة اللوحة</p>
              </div>
            </div>
            <ArrowLeft className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            to="/driver/transactions"
            className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100 hover:border-slate-300 transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center">
                <ReceiptText className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">سجل المعاملات</p>
                <p className="text-xs text-slate-500">تفاصيل كل مرور</p>
              </div>
            </div>
            <ArrowLeft className="w-4 h-4 text-slate-400" />
          </Link>
        </div>
      </Card>

      {/* Recent Transactions & Notifications */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent Transactions */}
        <Card
          className="xl:col-span-2"
          title="أحدث عمليات العبور"
          subtitle="آخر 5 معاملات مسجلة لمركباتك"
          headerAction={
            <Link
              to="/driver/transactions"
              className="text-xs font-bold text-blue-600 hover:text-blue-700"
            >
              عرض الكل
            </Link>
          }
          noPadding
        >
          {driverTransactions.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="لا توجد عمليات عبور بعد"
                description="عند مرور أي سيارة مسجلة من البوابات ستظهر المعاملات هنا."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold">اللوحة</th>
                    <th className="py-3 px-4 font-semibold">البوابة</th>
                    <th className="py-3 px-4 font-semibold">الرسوم</th>
                    <th className="py-3 px-4 font-semibold">التوقيت</th>
                    <th className="py-3 px-4 font-semibold">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {driverTransactions.slice(0, 5).map((txn) => (
                    <tr key={txn.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <PlateChip plateNumber={txn.plateNumber} />
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium">
                        {txn.tollGate}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                        {txn.fee} ج.م
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {txn.date}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={txn.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Notifications Panel */}
        <Card
          title="التنبيهات والإشعارات"
          subtitle={`${unreadCount} إشعارات غير مقروءة`}
          headerAction={
            unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllNotificationsRead('driver')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>قراءة الكل</span>
              </button>
            )
          }
        >
          {driverNotifications.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="لا توجد إشعارات"
              description="ستظهر هنا تنبيهات الخصم والشحن وحالات المراجعة."
            />
          ) : (
            <div className="space-y-3">
              {driverNotifications.map((ntf) => (
                <button
                  key={ntf.id}
                  type="button"
                  onClick={() => markNotificationRead(ntf.id)}
                  className={`w-full text-right p-3.5 rounded-xl border transition-colors cursor-pointer ${
                    ntf.read
                      ? 'bg-slate-50/50 border-slate-200'
                      : 'bg-blue-50/60 border-blue-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900">
                      {ntf.title}
                    </p>
                    {!ntf.read && (
                      <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0 mt-1" />
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {ntf.message}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1.5">{ntf.time}</p>
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
