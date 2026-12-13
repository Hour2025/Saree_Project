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
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { PlateChip, StatusBadge } from '../../components/common/StatusBadge';

function loadReadings(signal) {
  return Promise.all([driverService.history(signal), driverService.tolls(signal)]);
}

function GlassKpi({ title, value, subtitle, icon: Icon, tint }) {
  return (
    <div className="bg-white rounded-[26px] p-5 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-bold text-slate-500">{title}</p>
        <p className="text-3xl font-black text-slate-900 mt-1.5" dir="ltr">
          {value}
        </p>
        {subtitle && <p className="text-xs text-slate-500 mt-1 truncate">{subtitle}</p>}
      </div>
      <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${tint}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );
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
          <h1 className="text-2xl font-extrabold text-white">
            لوحة تحكم مدير النظام
          </h1>
          <p className="text-sm text-white/65 mt-1">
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

      {/* Unified Glass KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <GlassKpi
          title="إجمالي المستخدمين"
          value={Number(data.total_users).toLocaleString('en-US')}
          subtitle="حسابات السائقين والإدارة"
          icon={Users}
          tint="bg-rose-500/20 border-rose-400/35 text-rose-300"
        />

        <GlassKpi
          title="إجمالي السيارات المسجلة"
          value={Number(data.total_vehicles).toLocaleString('en-US')}
          subtitle="ملاكي، ميكروباص، ونقل"
          icon={Car}
          tint="bg-sky-500/20 border-sky-400/35 text-sky-300"
        />

        <GlassKpi
          title="إجمالي المعاملات المسجلة"
          value={Number(data.total_transactions).toLocaleString('en-US')}
          subtitle="عمليات الشحن والعبور"
          icon={ReceiptText}
          tint="bg-amber-500/20 border-amber-400/35 text-amber-300"
        />

        <GlassKpi
          title="إجمالي الإيرادات"
          value={`${Number(data.total_revenue).toLocaleString('en-US')} ج.م`}
          subtitle="رسوم العبور المحصّلة"
          icon={Banknote}
          tint="bg-emerald-500/20 border-emerald-400/35 text-emerald-300"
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
                    <stop offset="5%" stopColor="#fb7185" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#e11d48" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,200,215,0.14)" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#f8fafc' }} />
                <YAxis tick={{ fontSize: 12, fill: '#f8fafc' }} />
                <Tooltip
                  formatter={(value) => [`${Number(value).toLocaleString('en-US')} ج.م`, 'الإيراد']}
                  contentStyle={{
                    backgroundColor: '#1a0c14',
                    borderRadius: '14px',
                    borderColor: 'rgba(255,190,205,0.28)',
                    color: '#ffffff',
                    direction: 'rtl',
                    textAlign: 'right',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#fb7185"
                  strokeWidth={3}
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
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,200,215,0.14)" />
                <XAxis
                  dataKey="vehicle_type"
                  tickFormatter={(value) => vehicleTypes[value] || 'غير معروف'}
                  tick={{ fontSize: 12, fill: '#f8fafc' }}
                />
                <YAxis tick={{ fontSize: 12, fill: '#f8fafc' }} />
                <Tooltip
                  formatter={(value) => [`${Number(value).toLocaleString('en-US')} مركبة`, 'العدد']}
                  contentStyle={{
                    backgroundColor: '#1a0c14',
                    borderRadius: '14px',
                    borderColor: 'rgba(255,190,205,0.28)',
                    color: '#ffffff',
                    direction: 'rtl',
                    textAlign: 'right',
                  }}
                />
                <Bar dataKey="passages" fill="#e11d48" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Recent Detections Table */}
      <Card
        title="آخر اللوحات التي قرأتها الكاميرات"
        subtitle="متابعة فورية لقرارات البوابات ونسبة ثقة الذكاء الاصطناعي"
        headerAction={
          <Link
            to="/admin/transactions"
            className="text-xs font-bold text-rose-300 hover:text-rose-200"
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
                <th className="py-3 px-4 font-semibold">ثقة قراءة اللوحة</th>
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
                    #{record.id}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">
                    {gateNames.get(record.toll_location_id) || record.toll_location_id}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="text-xs font-bold">{percent(record.confidence_score)}</span>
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