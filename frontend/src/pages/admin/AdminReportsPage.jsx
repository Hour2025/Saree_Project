import { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { TrendingUp, Car, Sparkles, CheckCircle2 } from 'lucide-react';
import {
  ADMIN_AI_CONFIDENCE_DISTRIBUTION,
  ADMIN_DAILY_REVENUE_DATA,
  ADMIN_GATE_TRAFFIC_SUMMARY,
  ADMIN_PAYMENT_BREAKDOWN_DATA,
} from '../../data/mockData';
import Card from '../../components/common/Card';
import StatCard from '../../components/common/StatCard';

export default function AdminReportsPage() {
  const [period, setPeriod] = useState('week');

  const multiplier = period === 'month' ? 4 : 1;

  const revenueData = ADMIN_DAILY_REVENUE_DATA.map((d) => ({
    ...d,
    revenue: d.revenue * multiplier,
    traffic: d.traffic * multiplier,
  }));

  const gateData = ADMIN_GATE_TRAFFIC_SUMMARY.map((g) => ({
    ...g,
    passages: g.passages * multiplier,
    revenue: g.revenue * multiplier,
  }));

  const totalRev = revenueData.reduce((s, d) => s + d.revenue, 0);
  const totalPassages = revenueData.reduce((s, d) => s + d.traffic, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            التقارير والتحليلات الذكية
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            تحليلات الإيرادات، كثافة المرور على البوابات، ودقة محرك التعرف على اللوحات (ANPR)
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => setPeriod('week')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              period === 'week'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            آخر 7 أيام
          </button>
          <button
            type="button"
            onClick={() => setPeriod('month')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              period === 'month'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            التقدير الشهري
          </button>
        </div>
      </div>

      {/* Report Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="إجمالي إيرادات الفترة"
          value={`${totalRev.toLocaleString('ar-EG')} ج.م`}
          subtitle={period === 'week' ? 'خلال آخر 7 أيام' : 'تقدير 30 يوم'}
          icon={TrendingUp}
          accent="emerald"
        />
        <StatCard
          title="إجمالي حركة العبور"
          value={totalPassages.toLocaleString('ar-EG')}
          subtitle="مركبة عبر جميع البوابات"
          icon={Car}
          accent="blue"
        />
        <StatCard
          title="نسبة نجاح الدفع التلقائي"
          value="90.8%"
          subtitle="خصم فوري بدون تدخل بشري"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="متوسط دقة نموذج الـ AI"
          value="93.4%"
          subtitle="77.2% من القراءات فوق 90%"
          icon={Sparkles}
          accent="slate"
        />
      </div>

      {/* Charts Row 1: Revenue Analytics & Traffic by Gate */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="تحليل الإيرادات"
          subtitle="تطور الإيرادات المحصلة عبر الفترة المختارة"
        >
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={revenueData}
                margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="repRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(v) => [`${Number(v).toLocaleString()} ج.م`, 'الإيراد']}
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
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#repRevGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="تحليل الكثافة المرورية حسب البوابة"
          subtitle="عدد المركبات العابرة لكل بوابة طريق سريع"
        >
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={gateData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  type="category"
                  dataKey="gate"
                  width={130}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip
                  formatter={(v) => [`${Number(v).toLocaleString()} مركبة`, 'العبور']}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#e2e8f0',
                    direction: 'rtl',
                    textAlign: 'right',
                  }}
                />
                <Bar dataKey="passages" fill="#2563eb" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Charts Row 2: Payment Breakdown & AI Confidence Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="توزيع حالات الدفع والعبور"
          subtitle="نسبة العمليات الناجحة مقابل المعلقة والمرفوضة"
        >
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={ADMIN_PAYMENT_BREAKDOWN_DATA}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={95}
                  paddingAngle={4}
                >
                  {ADMIN_PAYMENT_BREAKDOWN_DATA.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => [`${Number(v).toLocaleString()} عملية`, 'العدد']}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#e2e8f0',
                    direction: 'rtl',
                    textAlign: 'right',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="توزيع دقة وثقة نموذج الذكاء الاصطناعي (ANPR)"
          subtitle="تصنيف القراءات حسب نسبة الثقة المئوية"
        >
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={ADMIN_AI_CONFIDENCE_DISTRIBUTION}
                margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="range" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(v) => [`${Number(v).toLocaleString()} قراءة`, 'العدد']}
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
    </div>
  );
}
