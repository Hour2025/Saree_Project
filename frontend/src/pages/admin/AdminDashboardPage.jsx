import { Link, useOutletContext } from 'react-router-dom';
import {
  Users,
  Car,
  ReceiptText,
  Banknote,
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
import { driverService } from '../../services/driverService';
import { vehicleTypes, percent, dateTime } from '../../services/presentation';
import { useResource } from '../../hooks/useResource';
import RequestState from '../../components/common/RequestState';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { PlateChip, StatusBadge } from '../../components/common/StatusBadge';

function loadReadings(signal) {
  return Promise.all([driverService.history(signal), driverService.tolls(signal)]);
}
export default function AdminDashboardPage() {
  const { dashboard } = useOutletContext();
  const readings = useResource(loadReadings);
  if (!dashboard.data) return <RequestState resource={dashboard} />;
  const data = dashboard.data;
  const pendingReviewsCount = data.pending_reviews;
  const [history = [], gates = []] = readings.data || [];
  const gateNames = new Map(gates.map((gate) => [gate.id, gate.name]));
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

        <Link to="/admin/reviews">
          <Button variant="primary" size="md">
            <ShieldAlert className="w-4 h-4" />
            <span>المراجعات المعلّقة ({pendingReviewsCount})</span>
          </Button>
        </Link>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="إجمالي المستخدمين"
          value={data.total_users.toLocaleString('ar-EG')}
          subtitle="حسابات السائقين والإدارة"
          icon={Users}
          accent="blue"
        />

        <StatCard
          title="إجمالي السيارات المسجلة"
          value={data.total_vehicles}
          subtitle="ملاكي، ميكروباص، ونقل"
          icon={Car}
          accent="slate"
        />

        <StatCard
          title="إجمالي المعاملات المسجلة"
          value={data.total_transactions}
          icon={ReceiptText}
          accent="amber"
        />

        <StatCard
          title="إجمالي الإيرادات"
          value={`${data.total_revenue.toLocaleString('ar-EG')} ج.م`}
          subtitle="رسوم العبور المحصّلة"
          icon={Banknote}
          accent="emerald"
        />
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
                data={data.daily_revenue}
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
                data={data.traffic_by_vehicle_type}
                margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="vehicle_type" tickFormatter={(value) => vehicleTypes[value] || 'غير معروف'} tick={{ fontSize: 12, fill: '#475569' }} />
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
                <Bar dataKey="passages" fill="#0f172a" radius={[8, 8, 0, 0]} />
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
        <RequestState resource={readings} />
        {readings.data && !history.length && <p className="p-4 text-sm">لا توجد قراءات حتى الآن.</p>}
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold">اللوحة المكتشفة</th>
                <th className="py-3 px-4 font-semibold">رقم الفحص</th>
                <th className="py-3 px-4 font-semibold">البوابة</th>
                <th className="py-3 px-4 font-semibold">الثقة (AI)</th>
                <th className="py-3 px-4 font-semibold">التوقيت</th>
                <th className="py-3 px-4 font-semibold">حالة البوابة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.slice(0, 6).map((record) => (
                <tr key={record.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <PlateChip plateNumber={record.raw_ocr_text || 'غير مقروءة'} />
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 font-medium whitespace-nowrap">
                    {record.id}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">{gateNames.get(record.toll_location_id) || record.toll_location_id}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className="text-xs font-bold"
                    >
                      {percent(record.confidence_score)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                    {dateTime(record.created_at)}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <StatusBadge status={record.gate_decision} />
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
