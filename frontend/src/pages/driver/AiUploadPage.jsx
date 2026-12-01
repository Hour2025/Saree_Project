import { useRef, useState } from 'react';
import {
  UploadCloud,
  ScanLine,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Image as ImageIcon,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  AI_SCAN_DEMO_SCENARIOS,
  TOLL_GATES,
  VEHICLE_TYPES,
  getFeeByVehicleType,
} from '../../data/mockData';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { PlateChip, StatusBadge } from '../../components/common/StatusBadge';

export default function AiUploadPage() {
  const { driverVehicles, walletBalance, runAiScanSimulation } = useApp();
  const fileInputRef = useRef(null);

  const [dragActive, setDragActive] = useState(false);
  const [selectedTollGate, setSelectedTollGate] = useState(TOLL_GATES[0]);
  const [previewImage, setPreviewImage] = useState(
    AI_SCAN_DEMO_SCENARIOS[0].previewImage
  );
  const [fileName, setFileName] = useState('عينة جاهزة: أ ب ج ١٢٣٤');
  const [simScenario, setSimScenario] = useState(AI_SCAN_DEMO_SCENARIOS[0]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);

  const handleFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewImage(e.target.result);
      setFileName(file.name);
      const primaryVehicle = driverVehicles[0];
      setSimScenario({
        id: 'CUSTOM-UPLOAD',
        label: 'صورة مرفوعة من المستخدم',
        plateNumber: primaryVehicle ? primaryVehicle.plateNumber : 'أ ب ج ١٢٣٤',
        vehicleType: primaryVehicle
          ? primaryVehicle.vehicleType
          : VEHICLE_TYPES[0].label,
        confidence: 95,
        gateStatus: 'OPEN',
        previewImage: e.target.result,
      });
      setResult(null);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleSelectScenario = (scenario) => {
    setSimScenario(scenario);
    setPreviewImage(scenario.previewImage);
    setFileName(scenario.label);
    setResult(null);
  };

  const handleAnalyze = () => {
    if (!previewImage) return;
    setIsAnalyzing(true);
    setResult(null);

    setTimeout(() => {
      const scanOutcome = runAiScanSimulation({
        previewImage,
        plateNumber: simScenario.plateNumber,
        vehicleType: simScenario.vehicleType,
        confidence: simScenario.confidence,
        tollGate: selectedTollGate,
        gateStatus: simScenario.gateStatus,
      });
      setResult(scanOutcome);
      setIsAnalyzing(false);
    }, 850);
  };

  const getConfidenceColor = (score) => {
    if (score >= 85) return 'bg-emerald-500';
    if (score >= 70) return 'bg-amber-500';
    return 'bg-red-500';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            محاكاة فحص السيارة بالذكاء الاصطناعي (ANPR)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            ارفع صورة سيارة أو اختر عينة جاهزة لاختبار استخراج اللوحة وحساب التعريفة وحالة البوابة
          </p>
        </div>
        <Badge variant="info">الرصيد الحالي: {walletBalance} ج.م</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upload & Configuration Column */}
        <Card
          className="lg:col-span-7"
          title="1. رفع الصورة واختيار البوابة"
          subtitle="يدعم سحب وإفلات الصور (JPG, PNG, WEBP) أو اختيار سيناريو تجريبي"
        >
          <div className="space-y-5">
            {/* Drag and Drop Area */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer ${
                dragActive
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-slate-50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
              <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-600 text-white flex items-center justify-center mb-3">
                <UploadCloud className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-900">
                اسحب صورة السيارة هنا أو اضغط للاختيار من جهازك
              </p>
              <p className="text-xs text-slate-500 mt-1">
                الملف المحدد حالياً: <span className="font-semibold">{fileName}</span>
              </p>
            </div>

            {/* Live Image Preview */}
            {previewImage && (
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 relative">
                <img
                  src={previewImage}
                  alt="معاينة صورة المركبة"
                  className="w-full h-56 object-contain bg-slate-900"
                />
                <div className="px-4 py-2.5 bg-slate-950/90 text-slate-200 text-xs flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-blue-400" />
                    <span>معاينة الكاميرا قبل التحليل</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectScenario(AI_SCAN_DEMO_SCENARIOS[0])}
                    className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>إعادة تعيين</span>
                  </button>
                </div>
              </div>
            )}

            {/* Quick Demo Presets */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-600">
                أو جرّب عينات محاكاة سريعة لكل حالات البوابة:
              </p>
              <div className="grid sm:grid-cols-3 gap-2">
                {AI_SCAN_DEMO_SCENARIOS.map((scen) => (
                  <button
                    key={scen.id}
                    type="button"
                    onClick={() => handleSelectScenario(scen)}
                    className={`p-2.5 rounded-xl border text-right text-xs font-semibold transition-all cursor-pointer ${
                      simScenario.id === scen.id
                        ? 'border-blue-600 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {scen.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Toll Gate Selector */}
            <div className="space-y-1.5">
              <label
                htmlFor="ai-toll-gate"
                className="block text-sm font-semibold text-slate-700"
              >
                بوابة الطريق السريع
              </label>
              <select
                id="ai-toll-gate"
                value={selectedTollGate}
                onChange={(e) => setSelectedTollGate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:border-blue-600 focus:ring-blue-600/20"
              >
                {TOLL_GATES.map((gate) => (
                  <option key={gate} value={gate}>
                    {gate}
                  </option>
                ))}
              </select>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              disabled={!previewImage || isAnalyzing}
              onClick={handleAnalyze}
            >
              <ScanLine className="w-5 h-5" />
              <span>
                {isAnalyzing
                  ? 'جارٍ تحليل اللوحة بالذكاء الاصطناعي...'
                  : 'بدء التحليل بالذكاء الاصطناعي'}
              </span>
            </Button>
          </div>
        </Card>

        {/* AI Result Column */}
        <Card
          className="lg:col-span-5"
          title="2. نتيجة التعرف وحالة البوابة"
          subtitle="مخرجات محرك الرؤية الحاسوبية ANPR"
        >
          {isAnalyzing ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center animate-pulse">
                <Sparkles className="w-7 h-7" />
              </div>
              <div>
                <p className="text-base font-bold text-slate-900">
                  جارٍ استخراج الحروف والأرقام المصرية...
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  يتم مطابقة اللوحة والتحقق من الرصيد وحساب التعريفة
                </p>
              </div>
            </div>
          ) : !result ? (
            <div className="py-14 text-center space-y-3 text-slate-500">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
                <ScanLine className="w-7 h-7" />
              </div>
              <p className="text-sm font-bold text-slate-700">
                في انتظار بدء التحليل
              </p>
              <p className="text-xs leading-relaxed max-w-xs mx-auto">
                اضغط على زر &quot;بدء التحليل بالذكاء الاصطناعي&quot; لعرض رقم اللوحة المكتشف ونسبة الثقة وقرار البوابة.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Gate Status Banner */}
              <div
                className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                  result.gateStatus === 'OPEN'
                    ? 'bg-emerald-50 border-emerald-200'
                    : result.gateStatus === 'PENDING_REVIEW'
                      ? 'bg-amber-50 border-amber-200'
                      : 'bg-red-50 border-red-200'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {result.gateStatus === 'OPEN' ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                  ) : result.gateStatus === 'PENDING_REVIEW' ? (
                    <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />
                  ) : (
                    <XCircle className="w-6 h-6 text-red-600 shrink-0" />
                  )}
                  <div>
                    <p className="text-xs text-slate-600 font-semibold">
                      قرار البوابة الفوري
                    </p>
                    <p className="text-sm font-extrabold text-slate-900">
                      {result.gateStatus === 'OPEN'
                        ? 'البوابة مفتوحة للعبور'
                        : result.gateStatus === 'PENDING_REVIEW'
                          ? 'تحويل للمراجعة اليدوية'
                          : 'البوابة مغلقة'}
                    </p>
                  </div>
                </div>
                <StatusBadge status={result.gateStatus} />
              </div>

              {/* Detected Plate */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  اللوحة المكتشفة
                </span>
                <PlateChip plateNumber={result.plateNumber} />
              </div>

              {/* Confidence Score Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-600">نسبة ثقة الذكاء الاصطناعي</span>
                  <span className="text-slate-900">{result.confidence}%</span>
                </div>
                <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${getConfidenceColor(
                      result.confidence
                    )}`}
                    style={{ width: `${result.confidence}%` }}
                  />
                </div>
              </div>

              {/* Metadata */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">نوع المركبة</p>
                  <p className="font-bold text-slate-900 mt-1">
                    {result.vehicleType}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">التعريفة المحسوبة</p>
                  <p className="font-extrabold text-blue-600 mt-1 text-sm">
                    {getFeeByVehicleType(result.vehicleType)} ج.م
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 text-slate-200 text-xs leading-relaxed">
                <span className="font-bold text-white block mb-1">
                  ملاحظة النظام ({result.id}):
                </span>
                {result.notes}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
