import { useMemo, useState } from 'react';
import {
  Wallet,
  PlusCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import { PlateChip, StatusBadge } from '../../components/common/StatusBadge';

const QUICK_AMOUNTS = [50, 100, 200, 500];
const PAYMENT_METHODS = [
  'بطاقة بنكية (Visa / Mastercard)',
  'فوري (Fawry)',
  'محفظة إلكترونية (Vodafone Cash / InstaPay)',
];

export default function DriverWalletPage() {
  const { walletBalance, walletHistory, topUpWallet } = useApp();

  const [filterTab, setFilterTab] = useState('ALL');
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [amount, setAmount] = useState('200');
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [error, setError] = useState('');

  const filteredHistory = useMemo(() => {
    if (filterTab === 'ALL') return walletHistory;
    if (filterTab === 'TOPUP')
      return walletHistory.filter((item) => item.type === 'TOPUP');
    if (filterTab === 'PAID')
      return walletHistory.filter(
        (item) => item.type === 'TOLL_PAYMENT' && item.status === 'SUCCESS'
      );
    return walletHistory.filter((item) => item.status === 'FAILED');
  }, [walletHistory, filterTab]);

  const handleTopUpSubmit = (e) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric < 10) {
      setError('أدخل مبلغ شحن صحيح لا يقل عن 10 ج.م.');
      return;
    }
    if (numeric > 10000) {
      setError('الحد الأقصى للشحن في العملية الواحدة 10,000 ج.م.');
      return;
    }
    topUpWallet(numeric, paymentMethod);
    setError('');
    setTopUpOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">المحفظة الرقمية</h1>
          <p className="text-sm text-slate-500 mt-1">
            اشحن رصيدك وتابع كل عمليات الخصم التلقائي على البوابات
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            setError('');
            setTopUpOpen(true);
          }}
        >
          <PlusCircle className="w-4 h-4" />
          <span>شحن المحفظة</span>
        </Button>
      </div>

      {/* Balance Card */}
      <div className="bg-gradient-to-l from-slate-950 via-blue-950 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-300">
            <Wallet className="w-4 h-4" />
            <span>الرصيد المتاح للاستخدام</span>
          </div>
          <p className="text-4xl sm:text-5xl font-extrabold tracking-tight">
            {walletBalance.toLocaleString('ar-EG')}{' '}
            <span className="text-xl font-bold text-blue-300">ج.م</span>
          </p>
          {walletBalance < 50 ? (
            <div className="inline-flex items-center gap-2 text-xs text-amber-300 bg-amber-500/15 border border-amber-400/30 px-3 py-1.5 rounded-lg">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>رصيدك أقل من 50 ج.م — يُفضّل الشحن لضمان فتح البوابات فوراً.</span>
            </div>
          ) : (
            <p className="text-xs text-slate-300">
              الرصيد كافٍ لعبور جميع البوابات السريعة بسلاسة.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_AMOUNTS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setAmount(String(preset));
                setError('');
                setTopUpOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-sm font-bold transition-colors cursor-pointer"
            >
              + {preset} ج.م
            </button>
          ))}
        </div>
      </div>

      {/* Wallet History */}
      <Card
        title="سجل حركات المحفظة"
        subtitle="تفاصيل عمليات الشحن، المدفوعات الناجحة، والمحاولات المرفوضة"
        headerAction={
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'ALL', label: 'الكل' },
              { id: 'TOPUP', label: 'شحن رصيد' },
              { id: 'PAID', label: 'مدفوعات ناجحة' },
              { id: 'FAILED', label: 'فاشلة' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  filterTab === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
      >
        {filteredHistory.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="لا توجد حركات في هذا التصنيف"
            description="جرّب اختيار تصنيف آخر أو شحن المحفظة."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredHistory.map((item) => {
              const isTopUp = item.type === 'TOPUP';
              const isFailed = item.status === 'FAILED';
              return (
                <div
                  key={item.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isFailed
                          ? 'bg-red-50 text-red-600'
                          : isTopUp
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-blue-50 text-blue-600'
                      }`}
                    >
                      {isTopUp ? (
                        <ArrowDownLeft className="w-5 h-5" />
                      ) : (
                        <ArrowUpRight className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {item.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="text-xs text-slate-500">{item.date}</span>
                        <span className="text-[11px] font-mono text-slate-400">
                          #{item.reference}
                        </span>
                        {item.plateNumber && (
                          <PlateChip plateNumber={item.plateNumber} />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <StatusBadge status={item.status} />
                    <span
                      className={`text-base font-extrabold whitespace-nowrap ${
                        isFailed
                          ? 'text-slate-400 line-through'
                          : isTopUp
                            ? 'text-emerald-600'
                            : 'text-slate-900'
                      }`}
                    >
                      {isTopUp ? `+${item.amount}` : item.amount} ج.م
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Top-Up Modal */}
      <Modal
        isOpen={topUpOpen}
        onClose={() => setTopUpOpen(false)}
        title="شحن المحفظة الرقمية"
        subtitle="اختر مبلغاً سريعاً أو أدخل مبلغاً مخصصاً"
      >
        <form onSubmit={handleTopUpSubmit} className="space-y-5">
          <div>
            <p className="text-xs font-semibold text-slate-600 mb-2">
              مبالغ شحن سريعة
            </p>
            <div className="grid grid-cols-4 gap-2">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setAmount(String(val));
                    setError('');
                  }}
                  className={`py-2.5 rounded-xl border text-sm font-bold transition-all cursor-pointer ${
                    Number(amount) === val
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                  }`}
                >
                  {val} ج.م
                </button>
              ))}
            </div>
          </div>

          <Input
            label="مبلغ الشحن (ج.م)"
            name="amount"
            type="number"
            min="10"
            max="10000"
            icon={CreditCard}
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              if (error) setError('');
            }}
            error={error}
            required
          />

          <div className="space-y-1.5">
            <label
              htmlFor="wallet-payment-method"
              className="block text-sm font-semibold text-slate-700"
            >
              وسيلة الدفع
            </label>
            <select
              id="wallet-payment-method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:border-blue-600 focus:ring-blue-600/20"
            >
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <Button variant="outline" onClick={() => setTopUpOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              تأكيد الشحن ({amount || 0} ج.م)
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
