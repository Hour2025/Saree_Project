import { useState } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  History,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { PlateChip, StatusBadge } from '../../components/common/StatusBadge';

export default function AdminManualVerificationPage() {
  const { manualReviews, approveManualReview, rejectManualReview } = useApp();

  const [activeTab, setActiveTab] = useState('PENDING');
  const [plateInputs, setPlateInputs] = useState({});
  const [plateErrors, setPlateErrors] = useState({});

  const pendingCases = manualReviews.filter((item) => item.status === 'PENDING');
  const historyCases = manualReviews.filter((item) => item.status !== 'PENDING');

  const getPlateValue = (item) => {
    if (plateInputs[item.id] !== undefined) return plateInputs[item.id];
    return item.suggestedPlate || item.aiExtractedText;
  };

  const handleApprove = (item) => {
    const corrected = getPlateValue(item).trim();
    if (!corrected || corrected.includes('؟') || corrected.length < 4) {
      setPlateErrors((prev) => ({
        ...prev,
        [item.id]: 'برجاء إدخال رقم اللوحة المصحح كاملاً بدون علامات استفهام.',
      }));
      return;
    }
    setPlateErrors((prev) => ({ ...prev, [item.id]: '' }));
    approveManualReview(item.id, corrected);
  };

  const handleReject = (item) => {
    rejectManualReview(item.id, 'رفض من المشرف — اللوحة غير واضحة أو غير مطابقة');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            طابور المراجعة اليدوية (Human-in-the-Loop)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            مراجعة الحالات منخفضة الثقة وتصحيح قراءة اللوحة قبل اعتماد الخصم المالي
          </p>
        </div>

        {/* Tabs */}
        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => setActiveTab('PENDING')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'PENDING'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            <span>قيد المراجعة ({pendingCases.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('HISTORY')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'HISTORY'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-4 h-4 text-blue-600" />
            <span>سجل المراجعات ({historyCases.length})</span>
          </button>
        </div>
      </div>

      {activeTab === 'PENDING' ? (
        pendingCases.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="لا توجد حالات معلقة حالياً"
            description="تمت مراجعة جميع القراءات منخفضة الثقة بنجاح!"
          />
        ) : (
          <div className="space-y-5">
            {pendingCases.map((item) => (
              <Card key={item.id}>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Images Column */}
                  <div className="lg:col-span-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <Badge variant="warning">حالة رقم {item.id}</Badge>
                      <span className="text-xs text-slate-500">
                        {item.capturedAt}
                      </span>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2 rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                        <img
                          src={item.originalImage}
                          alt="صورة المركبة الأصلية"
                          className="w-full h-44 object-contain"
                        />
                        <p className="px-3 py-1.5 bg-slate-950 text-[11px] text-slate-300">
                          الصورة الأصلية من كاميرا البوابة
                        </p>
                      </div>

                      <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 flex flex-col justify-between">
                        <div className="flex-1 flex items-center justify-center p-2">
                          <img
                            src={item.croppedPlateImage}
                            alt="مقتطف اللوحة"
                            className="w-full h-28 object-contain"
                          />
                        </div>
                        <p className="px-3 py-1.5 bg-slate-100 border-t border-slate-200 text-[11px] font-semibold text-slate-600 text-center">
                          اللوحة المقصوصة (Crop)
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Verification Form Column */}
                  <div className="lg:col-span-6 space-y-4">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <p className="text-slate-500">البوابة</p>
                        <p className="font-bold text-slate-900 mt-0.5">
                          {item.tollGate}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <p className="text-slate-500">نوع المركبة / الرسوم</p>
                        <p className="font-bold text-slate-900 mt-0.5">
                          {item.vehicleType} ({item.fee} ج.م)
                        </p>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-bold text-amber-900">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>قراءة الذكاء الاصطناعي الأولية:</span>
                        </span>
                        <span className="font-extrabold text-amber-900 bg-white px-2.5 py-0.5 rounded-lg border border-amber-200">
                          {item.aiExtractedText}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="text-amber-800">نسبة الثقة:</span>
                        <span className="font-extrabold text-amber-900">
                          {item.confidence}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-amber-200 overflow-hidden">
                        <div
                          className="h-full bg-amber-600 rounded-full"
                          style={{ width: `${item.confidence}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-amber-800">
                        سبب التحويل: {item.reason}
                      </p>
                    </div>

                    <Input
                      label="رقم اللوحة المصحح"
                      name={`corrected-${item.id}`}
                      value={getPlateValue(item)}
                      onChange={(e) => {
                        setPlateInputs((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }));
                        if (plateErrors[item.id]) {
                          setPlateErrors((prev) => ({ ...prev, [item.id]: '' }));
                        }
                      }}
                      error={plateErrors[item.id]}
                      helperText="راجع الصورة المقصوصة وعدّل الحروف أو الأرقام قبل الاعتماد"
                    />

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <Button
                        variant="primary"
                        className="flex-1"
                        onClick={() => handleApprove(item)}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>اعتماد ومتابعة الدفع</span>
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => handleReject(item)}
                      >
                        <XCircle className="w-4 h-4" />
                        <span>رفض</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : historyCases.length === 0 ? (
        <EmptyState
          icon={History}
          title="سجل المراجعات فارغ"
          description="ستظهر هنا جميع الحالات التي تم اعتمادها أو رفضها."
        />
      ) : (
        <Card noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">رقم الحالة</th>
                  <th className="py-3.5 px-4 font-semibold">قراءة الـ AI</th>
                  <th className="py-3.5 px-4 font-semibold">اللوحة المعتمدة</th>
                  <th className="py-3.5 px-4 font-semibold">البوابة</th>
                  <th className="py-3.5 px-4 font-semibold">المشرف</th>
                  <th className="py-3.5 px-4 font-semibold">توقيت القرار</th>
                  <th className="py-3.5 px-4 font-semibold">القرار</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historyCases.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-700">
                      {item.id}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {item.aiExtractedText} ({item.confidence}%)
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <PlateChip
                        plateNumber={item.correctedPlate || item.aiExtractedText}
                      />
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {item.tollGate}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-700">
                      {item.reviewedBy}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {item.reviewedAt}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={item.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
