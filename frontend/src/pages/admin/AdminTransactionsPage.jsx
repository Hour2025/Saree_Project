import { useCallback, useState } from 'react';
import { Download } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { loadTransactionReferences, describeTransactions } from '../../services/transactionDisplay';
import { paymentStatuses, transactionLabel } from '../../services/presentation';
import { useResource } from '../../hooks/useResource';
import RequestState from '../../components/common/RequestState';
import { TransactionsTable } from '../../components/TransactionsTable';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';

const emptyFilters = { plate: '', status: '', date_from: '', date_to: '' };
const loadReferences = (signal) => loadTransactionReferences(adminService, signal);

function exportCsv(rows) {
  function cell(value) {
    let text = String(value ?? '');
    if (/^[\s]*[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  }
  const headings = ['رقم المعاملة', 'النوع', 'المحفظة', 'اللوحة', 'البوابة', 'المبلغ بالجنيه', 'الحالة', 'التاريخ UTC', 'سبب الفشل'];
  const lines = [headings, ...rows.map((row) => [row.id, transactionLabel(row), row.wallet_id, row.plate,
    row.gate, row.amount, paymentStatuses[row.status], row.created_at, row.failure_reason])];
  const blob = new Blob(['\uFEFF', lines.map((line) => line.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `saree-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AdminTransactionsPage() {
  const [form, setForm] = useState(emptyFilters);
  const [filters, setFilters] = useState({});
  const references = useResource(loadReferences);
  const load = useCallback((signal) => adminService.transactions(filters, signal), [filters]);
  const transactions = useResource(load);
  const rows = references.data && transactions.data && describeTransactions(transactions.data, references.data);
  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  return <div className="space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-extrabold">سجل معاملات النظام</h1>
      <Button variant="secondary" disabled={!rows?.length} onClick={() => exportCsv(rows)}><Download size={16} />تصدير النتائج CSV</Button>
    </header>
    <Card><form onSubmit={(e) => {
      e.preventDefault();
      setFilters(Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()]).filter(([, value]) => value)));
    }} className="space-y-4">
      <div className="grid md:grid-cols-4 gap-4">
        <Input name="plate" label="رقم اللوحة كاملًا" maxLength={64} value={form.plate} onChange={update('plate')} />
        <label className="field-label">الحالة<select className="field-select" value={form.status} onChange={update('status')}>
          <option value="">كل الحالات</option>{Object.entries(paymentStatuses).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
        </select></label>
        <Input name="date_from" label="من تاريخ (UTC)" type="date" max={form.date_to || undefined} value={form.date_from} onChange={update('date_from')} />
        <Input name="date_to" label="إلى تاريخ (UTC)" type="date" min={form.date_from || undefined} value={form.date_to} onChange={update('date_to')} />
      </div>
      <div className="flex gap-2">
        <Button type="submit">تطبيق الفلاتر</Button>
        <Button variant="outline" onClick={() => { setForm(emptyFilters); setFilters({}); }}>إعادة الضبط</Button>
      </div>
    </form></Card>
    <RequestState resource={references} /><RequestState resource={transactions} />
    {rows && <TransactionsTable rows={rows} />}
  </div>;
}
