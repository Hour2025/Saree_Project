import { useState } from 'react';
import { driverService } from '../../services/driverService';
import { loadTransactionReferences, describeTransactions } from '../../services/transactionDisplay';
import { paymentStatuses, transactionLabel, searchText } from '../../services/presentation';
import { useResource } from '../../hooks/useResource';
import RequestState from '../../components/common/RequestState';
import { TransactionsTable } from '../../components/TransactionsTable';
import Input from '../../components/common/Input';
import Card from '../../components/common/Card';

async function load(signal) {
  const [rows, references] = await Promise.all([driverService.transactions(signal), loadTransactionReferences(driverService, signal)]);
  return { rows: describeTransactions(rows, references), gates: references.gates };
}

export default function DriverTransactionsPage() {
  const resource = useResource(load);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [gate, setGate] = useState('');
  if (!resource.data) return <RequestState resource={resource} />;
  const query = searchText(search);
  const filtered = resource.data.rows.filter((row) => {
    const searchable = [row.id, row.plate, row.gate, transactionLabel(row)].some((value) =>
      searchText(value).includes(query));
    return searchable && (!status || status === row.status) && (!gate || gate === String(row.toll_location_id));
  });
  return <div className="space-y-6">
    <h1 className="text-2xl font-extrabold">سجل المعاملات</h1>
    <Card><div className="grid md:grid-cols-3 gap-4">
      <Input name="search" label="بحث برقم المعاملة أو اللوحة أو البوابة" value={search} onChange={(e) => setSearch(e.target.value)} />
      <label className="field-label">حالة المعاملة<select className="field-select" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">كل الحالات</option>{Object.entries(paymentStatuses).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
      </select></label>
      <label className="field-label">بوابة العبور<select className="field-select" value={gate} onChange={(e) => setGate(e.target.value)}>
        <option value="">كل البوابات</option>{[...resource.data.gates].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
    </div></Card>
    <TransactionsTable rows={filtered} />
  </div>;
}
