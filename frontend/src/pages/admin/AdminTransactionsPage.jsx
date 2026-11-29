import { useMemo, useState } from 'react';
import { Search, Download, Eye, ReceiptText, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import { PlateChip, StatusBadge } from '../../components/common/StatusBadge';

export default function AdminTransactionsPage() {
  const { transactions } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedTxn, setSelectedTxn] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      const matchesSearch =
        !q ||
        t.plateNumber.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.ownerName.toLowerCase().includes(q) ||
        t.tollGate.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === 'ALL' || t.status === statusFilter;
      const matchesDate = !dateFilter || t.isoDate === dateFilter;
      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [transactions, search, statusFilter, dateFilter]);

  const handleExportCsv = () => {
    if (filtered.length === 0) return;

    const headers = [
      'Transaction ID',
      'Owner Name',
      'Plate Number',
      'Vehicle Type',
      'Toll Gate',
      'Fee (EGP)',
      'Confidence (%)',
      'Date',
      'Status',
    ];

    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = filtered.map((t) =>
      [
        t.id,
        t.ownerName,
        t.plateNumber,
        t.vehicleType,
        t.tollGate,
        t.fee,
        t.confidence,
        t.date,
        t.status,
      ]
        .map(escapeCell)
        .join(',')
    );

    const csvContent = `\uFEFF${[headers.join(','), ...rows].join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `saree-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setDateFilter('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            سجل معاملات النظام
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            جميع عمليات المرور والتحصيل عبر كل البوابات مع إمكانية التصدير CSV
          </p>
        </div>

        <Button
          variant="secondary"
          disabled={filtered.length === 0}
          onClick={handleExportCsv}
        >
          <Download className="w-4 h-4" />
          <span>تصدير CSV ({filtered.length})</span>
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div className="md:col-span-2">
            <Input
              icon={Search}
              placeholder="بحث برقم اللوحة أو المعاملة أو المالك..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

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

          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="تصفية حسب التاريخ"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:border-blue-600 focus:ring-blue-600/20"
            />
            {(search || statusFilter !== 'ALL' || dateFilter) && (
              <button
                type="button"
                onClick={resetFilters}
                title="إعادة ضبط الفلاتر"
                className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card noPadding>
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={ReceiptText}
              title="لا توجد معاملات مطابقة"
              description="جرّب تغيير معايير البحث أو إزالة فلتر التاريخ."
              action={
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  إظهار كل المعاملات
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
                  <th className="py-3.5 px-4 font-semibold">المالك</th>
                  <th className="py-3.5 px-4 font-semibold">البوابة</th>
                  <th className="py-3.5 px-4 font-semibold">الرسوم</th>
                  <th className="py-3.5 px-4 font-semibold">التاريخ</th>
                  <th className="py-3.5 px-4 font-semibold">الحالة</th>
                  <th className="py-3.5 px-4 font-semibold">التفاصيل</th>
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
                    <td className="py-3.5 px-4 font-medium text-slate-800 whitespace-nowrap">
                      {txn.ownerName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{txn.tollGate}</td>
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
                        <span>عرض</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Details Modal */}
      <Modal
        isOpen={Boolean(selectedTxn)}
        onClose={() => setSelectedTxn(null)}
        title={`تفاصيل المعاملة ${selectedTxn?.id || ''}`}
        subtitle={selectedTxn?.ownerName}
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
              <div className="flex items-center gap-2">
                <StatusBadge status={selectedTxn.status} />
                <StatusBadge status={selectedTxn.gateStatus} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-slate-200">
                <p className="text-slate-500">المالك</p>
                <p className="font-bold text-slate-900 mt-1">
                  {selectedTxn.ownerName}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-slate-200">
                <p className="text-slate-500">نوع المركبة</p>
                <p className="font-bold text-slate-900 mt-1">
                  {selectedTxn.vehicleType}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-slate-200">
                <p className="text-slate-500">البوابة</p>
                <p className="font-bold text-slate-900 mt-1">
                  {selectedTxn.tollGate}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-slate-200">
                <p className="text-slate-500">الرسوم / الثقة</p>
                <p className="font-bold text-blue-600 mt-1">
                  {selectedTxn.fee} ج.م • {selectedTxn.confidence}%
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <p className="font-bold text-slate-700 mb-1">الملاحظات وسجل الدفع</p>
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
