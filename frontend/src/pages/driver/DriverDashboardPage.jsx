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
} from 'lucide-react';
import { useApp } from '../../context/useApp';
import { driverService } from '../../services/driverService';
import { dateTime, transactionLabel } from '../../services/presentation';
import { useResource } from '../../hooks/useResource';
import RequestState from '../../components/common/RequestState';
import Notifications from '../../components/Notifications';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';

async function loadDashboard(signal) {
  return Promise.all([driverService.wallet(signal), driverService.vehicles(signal), driverService.transactions(signal)]);
}

export default function DriverDashboardPage() {
  const { currentUser } = useApp();
  const { notifications } = useOutletContext();
  const resource = useResource(loadDashboard);
  if (!resource.data) return <RequestState resource={resource} />;
  const [{ balance: walletBalance }, driverVehicles, driverTransactions] = resource.data;
  const passages = driverTransactions.filter((item) => item.transaction_type === 'TOLL_PAYMENT');
  const lastTxn = passages[0];
  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-l from-slate-950 via-blue-950 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-blue-300">
            لوحة تحكم السائق • منصة سريع للدفع الذكي
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            أهلاً بك، {currentUser.full_name}
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            تابع رصيد محفظتك، أضف سياراتك بلوحاتها المصرية، وافحص لوحة مركبتك بالذكاء الاصطناعي لحظياً.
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
          title="محاولات دفع رسوم العبور"
          value={passages.length}
          subtitle={`${passages.filter((t) => t.status === 'SUCCESS').length} عملية ناجحة`}
          icon={Route}
          accent="slate"
        />

        <StatCard
          title="آخر معاملة عبور"
          value={lastTxn ? `${lastTxn.amount} ج.م` : '—'}
          subtitle={lastTxn ? dateTime(lastTxn.created_at) : 'لا توجد رحلات بعد'}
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
                <p className="text-sm font-bold text-slate-900">فحص لوحة السيارة</p>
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
          title="أحدث المعاملات"
          subtitle="آخر 5 حركات شحن وعبور"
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
                title="لا توجد معاملات بعد"
                description="ستظهر هنا حركات الشحن وسداد الرسوم."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold">رقم المعاملة</th>
                    <th className="py-3 px-4 font-semibold">النوع</th>
                    <th className="py-3 px-4 font-semibold">المبلغ</th>
                    <th className="py-3 px-4 font-semibold">التوقيت</th>
                    <th className="py-3 px-4 font-semibold">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {driverTransactions.slice(0, 5).map((txn) => (
                    <tr key={txn.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        #{txn.id}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium">
                        {transactionLabel(txn)}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                        {txn.amount} ج.م
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {dateTime(txn.created_at)}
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
        <Card title="التنبيهات والإشعارات" noPadding>
          <Notifications resource={notifications} />
        </Card>
      </div>
    </div>
  );
}
