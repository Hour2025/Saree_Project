import { useMemo, useState } from 'react';
import { Search, Eye, ReceiptText } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TOLL_GATES } from '../../data/mockData';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import { PlateChip, StatusBadge } from '../../components/common/StatusBadge';

export default function DriverTransactionsPage() {
  const { currentUser, driverVehicles, transactions } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [gateFilter, setGateFilter] = useState('ALL');
  const [selectedTxn, setSelectedTxn] = useState(null);

  const driverTransactions = useMemo(() => {
    return transactions.filter(
      (t) =>
        t.ownerId === currentUser.id ||
        driverVehicles.some((v) => v.plateNumber === t.plateNumber)
    );
  }, [transactions, currentUser.id, driverVehicles]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return driverTransactions.filter((t) => {
      const matchesSearch =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.plateNumber.toLowerCase().includes(q) ||
        t.tollGate.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === 'ALL' || t.status === statusFilter;
      const matchesGate = gateFilter === 'ALL' || t.tollGate === gateFilter;
      return matchesSearch && matchesStatus && matchesGate;
    });
  }, [driverTransactions, search, statusFilter, gateFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">سجل المعاملات</h1>
        <p className="text-sm text-slate-500 mt-1">
          استعرض جميع عمليات العبور والرسوم المخصومة وتفاصيل كل معاملة
        </p>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            icon={Search}
            placeholder="بحث برقم المعاملة أو اللوحة..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            aria-label="تصفية حسب الحالة"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:border-blue-600 focus:ring-blue-600/20"
          >
            <option value="ALL">كل الحالات</option>
            <option value="SUCCESS">مكتملة بنجاح</option>
            <option value="PENDING_REVIEW">قيد المراجعة</option>
            <option value="FAILED">مرفوضة / فاشلة</option>
          </select>

          <select
            aria-label="تصفية حسب البوابة"
            value={gateFilter}
            onChange={(e) => setGateFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:border-blue-600 focus:ring-blue-600/20"
          >
            <option value="ALL">كل البوابات</option>
            {TOLL_GATES.map((gate) => (
              <option key={gate} value={gate}>
                {gate}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Transactions Table */}
      <Card noPadding>
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={ReceiptText}
              title="لا توجد معاملات مطابقة"
              description="عدّل كلمات البحث أو الفلاتر لعرض العمليات."
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('ALL');
                    setGateFilter('ALL');
                  }}
                >
                  إعادة ضبط الفلاتر
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">رقم المعاملة</th>
                  <th className="py-3.5 px-4 font-semibold">اللوحة</th>
                  <th className="py-3.5 px-4 font-semibold">البوابة</th>
                  <th className="py-3.5 px-4 font-semibold">نوع المركبة</th>
                  <th className="py-3.5 px-4 font-semibold">الرسوم</th>
                  <th className="py-3.5 px-4 font-semibold">التاريخ والوقت</th>
                  <th className="py-3.5 px-4 font-semibold">الحالة</th>
                  <th className="py-3.5 px-4 font-semibold">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((txn) => (
                  <tr key={txn.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-700 whitespace-nowrap">
                      {txn.id}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <PlateChip plateNumber={txn.plateNumber} />
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      {txn.tollGate}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {txn.vehicleType}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-slate-900 whitespace-nowrap">
                      {txn.fee} ج.م
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {txn.date}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={txn.status} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedTxn(txn)}
                      >
                        <Eye className="w-4 h-4" />
                        <span>التفاصيل</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Transaction Details Modal */}
      <Modal
        isOpen={Boolean(selectedTxn)}
        onClose={() => setSelectedTxn(null)}
        title={`تفاصيل المعاملة ${selectedTxn?.id || ''}`}
        subtitle={selectedTxn?.date}
        footer={
          <Button variant="outline" onClick={() => setSelectedTxn(null)}>
            إغلاق
          </Button>
        }
      >
        {selectedTxn && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
              <PlateChip plateNumber={selectedTxn.plateNumber} />
              <StatusBadge status={selectedTxn.status} />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-slate-200">
                <p className="text-slate-500">البوابة</p>
                <p className="font-bold text-slate-900 mt-1">
                  {selectedTxn.tollGate}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-slate-200">
                <p className="text-slate-500">نوع المركبة</p>
                <p className="font-bold text-slate-900 mt-1">
                  {selectedTxn.vehicleType}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-slate-200">
                <p className="text-slate-500">الرسوم المقررة</p>
                <p className="font-extrabold text-blue-600 mt-1 text-sm">
                  {selectedTxn.fee} ج.م
                </p>
              </div>
              <div className="p-3 rounded-xl border border-slate-200">
                <p className="text-slate-500">نسبة ثقة الـ AI</p>
                <p className="font-bold text-slate-900 mt-1">
                  {selectedTxn.confidence}%
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <p className="font-bold text-slate-700 mb-1">وسيلة الدفع والملاحظات</p>
              <p className="text-slate-600">
                {selectedTxn.paymentMethod} — {selectedTxn.notes}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
