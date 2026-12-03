import { useState } from 'react';
import { Eye } from 'lucide-react';
import { dateTime, paymentStatuses, percent, transactionLabel } from '../services/presentation';
import Card from './common/Card';
import EmptyState from './common/EmptyState';
import Button from './common/Button';
import Modal from './common/Modal';
import { StatusBadge } from './common/StatusBadge';

export function TransactionsTable({ rows }) {
  const [selected, setSelected] = useState(null);
  const row = rows.find((item) => item.id === selected);
  return <Card noPadding>
    {!rows.length ? <EmptyState title="لا توجد معاملات مطابقة" /> : <div className="overflow-x-auto">
      <table className="w-full text-right text-sm whitespace-nowrap">
        <thead className="bg-slate-50 text-slate-600"><tr>
          {['رقم المعاملة', 'النوع', 'اللوحة', 'البوابة', 'المبلغ', 'التوقيت', 'الحالة', 'التفاصيل'].map((label) => <th key={label} className="p-3">{label}</th>)}
        </tr></thead><tbody className="divide-y divide-slate-100">
          {rows.map((item) => <tr key={item.id} className="hover:bg-slate-50">
            <td className="p-3">#{item.id}</td><td className="p-3">{transactionLabel(item)}</td>
            <td className="p-3">{item.plate || '—'}</td><td className="p-3">{item.gate || '—'}</td>
            <td className="p-3 font-bold">{item.amount} ج.م</td><td className="p-3">{dateTime(item.created_at)}</td>
            <td className="p-3"><StatusBadge status={item.status} /></td>
            <td className="p-3"><Button size="sm" variant="outline" onClick={() => setSelected(item.id)}><Eye size={14} />التفاصيل</Button></td>
          </tr>)}
        </tbody>
      </table>
    </div>}
    <Modal isOpen={Boolean(row)} onClose={() => setSelected(null)} title={`تفاصيل المعاملة #${selected}`}>
      {row && <dl className="grid grid-cols-2 gap-3 text-sm">
        {[
          ['العملية', transactionLabel(row)], ['المبلغ', `${row.amount} ج.م`], ['الحالة', paymentStatuses[row.status]],
          ['المحفظة', row.wallet_id], ['التوقيت', dateTime(row.created_at)], ['البوابة', row.gate], ['اللوحة', row.plate],
          ['رقم الفحص', row.recognition_id], ['ثقة القراءة', row.record && percent(row.record.confidence_score)],
          ['قرار البوابة', row.record?.gate_decision], ['سبب الفشل', row.failure_reason],
        ].filter(([, value]) => value != null && value !== '').map(([label, value]) => <div key={label}>
          <dt className="text-slate-500">{label}</dt><dd className="font-bold">{value}</dd>
        </div>)}
      </dl>}
    </Modal>
  </Card>;
}
