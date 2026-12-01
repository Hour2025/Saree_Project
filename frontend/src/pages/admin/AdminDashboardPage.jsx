import { Link } from 'react-router-dom';
import {
  Users,
  Car,
  ReceiptText,
  Banknote,
  CheckCircle2,
  Clock,
  XCircle,
  ShieldAlert,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import {
  ADMIN_DAILY_REVENUE_DATA,
  ADMIN_TOTAL_USERS_COUNT,
  ADMIN_TRAFFIC_BY_VEHICLE_TYPE,
} from '../../data/mockData';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { PlateChip, StatusBadge } from '../../components/common/StatusBadge';

export default function AdminDashboardPage() {
  const { adminVehicles, transactions, manualReviews } = useApp();

  const successCount = transactions.filter((t) => t.status === 'SUCCESS').length;
  const pendingCount = transactions.filter(
    (t) => t.status === 'PENDING_REVIEW'
  ).length;
  const failedCount = transactions.filter((t) => t.status === 'FAILED').length;

  const liveSuccessRevenue = transactions
    .filter((t) => t.status === 'SUCCESS')
    .reduce((sum, t) => sum + t.fee, 0);

  const weeklyBaseRevenue = ADMIN_DAILY_REVENUE_DATA.reduce(
    (sum, d) => sum + d.revenue,
    0
  );
  const totalRevenue = weeklyBaseRevenue + liveSuccessRevenue;
  const pendingReviewsCount = manualReviews.filter(
    (r) => r.status === 'PENDING'
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            لوحة تحكم مدير النظام
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            متابعة شاملة لحركة البوابات، الإيرادات، وأداء محرك الذكاء الاصطناعي
          </p>
        </div>

        {pendingReviewsCount > 0 && (
          <Link to="/admin/reviews">
            <Button variant="primary" size="md">
              <ShieldAlert className="w-4 h-4" />
              <span>مراجعة {pendingReviewsCount} حالات معلقة</span>
            </Button>
          </Link>
        )}
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="إجمالي المستخدمين"
          value={ADMIN_TOTAL_USERS_COUNT.toLocaleString('ar-EG')}
          subtitle="سائقون مسجلون بالمنصة"
          icon={Users}
          accent="blue"
          trend="+12% هذا الشهر"
          trendDirection="up"
        />

        <StatCard
          title="إجمالي السيارات المسجلة"
          value={adminVehicles.length}
          subtitle="ملاكي، ميكروباص، ونقل"
          icon={Car}
          accent="slate"
        />

        <StatCard
          title="إجمالي المعاملات المسجلة"
          value={transactions.length}
          subtitle={`${successCount} ناجحة • ${pendingCount} معلقة • ${failedCount} مرفوضة`}
          icon={ReceiptText}
          accent="amber"
        />

        <StatCard
          title="إجمالي الإيرادات"
          value={`${totalRevenue.toLocaleString('ar-EG')} ج.م`}
          subtitle="إيرادات الأسبوع + العمليات اللحظية"
          icon={Banknote}
          accent="emerald"
          trend="+8.4%"
          trendDirection="up"
        />
      </div>

      {/* Transaction Status Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-semibold">عمليات ناجحة</p>
              <p className="text-xl font-extrabold text-slate-900">{successCount}</p>
            </div>
          </div>
          <Badge variant="success">OPEN</Badge>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-semibold">
                قيد المراجعة اليدوية
              </p>
              <p className="text-xl font-extrabold text-slate-900">{pendingCount}</p>
            </div>
          </div>
          <Badge variant="warning">PENDING_REVIEW</Badge>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-semibold">
                عمليات مرفوضة / فاشلة
              </p>
              <p className="text-xl font-extrabold text-slate-900">{failedCount}</p>
            </div>
          </div>
          <Badge variant="danger">CLOSED</Badge>
        </div>
      </div>

      {/* Recharts Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="الإيرادات اليومية (ج.م)"
          subtitle="إجمالي التحصيل عبر بوابات الطرق السريعة خلال آخر 7 أيام"
        >
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={ADMIN_DAILY_REVENUE_DATA}
                margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="adminRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(value) => [`${Number(value).toLocaleString()} ج.م`, 'الإيراد']}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#e2e8f0',
                    direction: 'rtl',
                    textAlign: 'right',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fill="url(#adminRevGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="حركة المرور حسب نوع المركبة"
          subtitle="عدد المركبات العابرة لكل فئة تسعير"
        >
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={ADMIN_TRAFFIC_BY_VEHICLE_TYPE}
                margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(value) => [`${Number(value).toLocaleString()} مركبة`, 'العدد']}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#e2e8f0',
                    direction: 'rtl',
                    textAlign: 'right',
                  }}
                />
                <Bar dataKey="count" fill="#0f172a" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Recent Detections Table */}
      <Card
        title="أحدث قراءات الكاميرات (ANPR Detections)"
        subtitle="متابعة فورية لقرارات البوابات ونسبة ثقة الذكاء الاصطناعي"
        headerAction={
          <Link
            to="/admin/transactions"
            className="text-xs font-bold text-blue-600 hover:text-blue-700"
          >
            عرض كل المعاملات
          </Link>
        }
        noPadding
      >
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold">اللوحة المكتشفة</th>
                <th className="py-3 px-4 font-semibold">المالك</th>
                <th className="py-3 px-4 font-semibold">البوابة</th>
                <th className="py-3 px-4 font-semibold">الثقة (AI)</th>
                <th className="py-3 px-4 font-semibold">الرسوم</th>
                <th className="py-3 px-4 font-semibold">حالة البوابة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.slice(0, 6).map((txn) => (
                <tr key={txn.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <PlateChip plateNumber={txn.plateNumber} />
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 font-medium whitespace-nowrap">
                    {txn.ownerName}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">{txn.tollGate}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`text-xs font-bold ${
                        txn.confidence >= 85
                          ? 'text-emerald-700'
                          : txn.confidence >= 70
                            ? 'text-amber-700'
                            : 'text-red-700'
                      }`}
                    >
                      {txn.confidence}%
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                    {txn.fee} ج.م
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <StatusBadge status={txn.gateStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
