import { BarChart, Bar, ResponsiveContainer, CartesianGrid, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { Banknote, ScanLine, Car, Activity } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { percent, paymentStatuses } from '../../services/presentation';
import { useResource } from '../../hooks/useResource';
import RequestState from '../../components/common/RequestState';
import Card from '../../components/common/Card';
import StatCard from '../../components/common/StatCard';

function ReportChart({ title, data, series }) {
  return <Card title={title}>
    <div className="h-72 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: 4, right: 10, top: 8, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="name" interval={0} tick={{ fontSize: 11 }} height={50} />
          <YAxis allowDecimals={false} width={44} />
          <Tooltip /><Legend />
          {series.map(([field, label, fill]) => <Bar key={field} dataKey={field} name={label} fill={fill} radius={[5, 5, 0, 0]} />)}
        </BarChart>
      </ResponsiveContainer>
    </div>
  </Card>;
}

export default function AdminReportsPage() {
  const resource = useResource(adminService.reports);
  if (!resource.data) return <RequestState resource={resource} />;
  const { total_revenue, total_recognitions, traffic_by_gate, payment_breakdown, ai_confidence } = resource.data;
  const threshold = percent(ai_confidence.threshold);
  return <div className="space-y-6">
    <h1 className="text-2xl font-extrabold">التقارير والتحليلات</h1>
    <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <StatCard title="إجمالي رسوم العبور المحصلة" value={`${total_revenue.toLocaleString('ar-EG')} ج.م`} icon={Banknote} accent="emerald" />
      <StatCard title="إجمالي قراءات اللوحات" value={total_recognitions} icon={ScanLine} />
      <StatCard title="مرات فتح البوابات" value={traffic_by_gate.reduce((sum, gate) => sum + gate.passages, 0)} icon={Car} />
      <StatCard title="متوسط ثقة القراءة" value={percent(ai_confidence.average)} icon={Activity} accent="amber" />
    </div>
    <ReportChart title="القراءات والعبور حسب البوابة" data={traffic_by_gate}
      series={[[ 'recognitions', 'قراءات اللوحات', '#2563eb' ], [ 'passages', 'مرات العبور', '#059669' ]]} />
    <div className="grid lg:grid-cols-2 gap-6">
      <ReportChart title="حالات دفع رسوم العبور"
        data={Object.entries(payment_breakdown).map(([status, count]) => ({ name: paymentStatuses[status], count }))}
        series={[[ 'count', 'محاولات الدفع', '#2563eb' ]]} />
      <ReportChart title="ثقة التعرف على اللوحات"
        data={[{ name: `أقل من ${threshold}`, count: ai_confidence.below_threshold },
          { name: `${threshold} فأكثر`, count: ai_confidence.at_or_above_threshold }]}
        series={[[ 'count', 'القراءات', '#0f172a' ]]} />
    </div>
  </div>;
}
