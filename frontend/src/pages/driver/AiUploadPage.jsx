import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ScanLine, UploadCloud } from 'lucide-react';
import { driverService } from '../../services/driverService';
import { useResource } from '../../hooks/useResource';
import { errorMessage, percent } from '../../services/presentation';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { StatusBadge, PlateChip } from '../../components/common/StatusBadge';
import RequestState, { ErrorNotice } from '../../components/common/RequestState';
import RecognitionImages from '../../components/RecognitionImages';

export default function AiUploadPage() {
  const tolls = useResource(driverService.tolls);
  const { notifications } = useOutletContext();
  const [selection, setSelection] = useState(null);
  const file = selection?.file;
  const preview = selection?.url;
  const [gateId, setGateId] = useState('');
  const [simulate, setSimulate] = useState(false);
  const [plate, setPlate] = useState('');
  const [confidence, setConfidence] = useState('0.95');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  useEffect(() => {
    return () => { if (preview) URL.revokeObjectURL(preview); };
  }, [preview]);
  const selectedGate = gateId || tolls.data?.[0]?.id || '';
  function chooseFile(image) {
    if (image && !busy) {
      setSelection({ file: image, url: URL.createObjectURL(image) });
      setResult(null);
      setError('');
    }
  }
  async function submit(event) {
    event.preventDefault();
    if (!file || !selectedGate || busy) return;
    const form = new FormData();
    form.append('file', file);
    form.append('toll_location_id', selectedGate);
    if (import.meta.env.DEV && simulate) {
      form.append('simulated_plate', plate.trim());
      form.append('simulated_confidence', confidence);
    }
    setError('');
    setResult(null);
    setBusy(true);
    try {
      setResult(await driverService.upload(form));
      notifications.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return <div className="space-y-6">
    <h1 className="text-2xl font-extrabold">فحص لوحة المركبة بالذكاء الاصطناعي</h1>
    <div className="grid lg:grid-cols-2 gap-6 items-start">
      <Card title="صورة المركبة والبوابة">
        <RequestState resource={tolls} />
        {tolls.data && <form onSubmit={submit} className="space-y-4">
          <fieldset disabled={busy} className="space-y-4">
            <label className="field-label">بوابة العبور
              <select className="field-select" value={selectedGate} onChange={(e) => setGateId(e.target.value)} required>
                {!tolls.data.length && <option value="">لا توجد بوابات نشطة</option>}
                {tolls.data.map((gate) => <option value={gate.id} key={gate.id}>{gate.name}</option>)}
              </select>
            </label>
            <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); chooseFile(e.dataTransfer.files[0]); }}
              className="block bg-slate-50 border-2 border-dashed border-blue-200 rounded-2xl p-4 text-center cursor-pointer">
              <UploadCloud className="mx-auto mb-2 text-blue-600" />
              <span className="block text-sm mb-2">اسحب صورة المركبة هنا أو اختر ملفًا</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => chooseFile(e.target.files[0])} />
              {file && <span className="block text-xs mt-2">{file.name}</span>}
              {preview && <img src={preview} alt="معاينة الصورة المختارة" className="max-h-40 mx-auto mt-3 object-contain" />}
            </label>
            {import.meta.env.DEV && <details onToggle={(e) => { if (!e.currentTarget.open) setSimulate(false); }} className="rounded-xl border border-slate-200 p-3">
              <summary className="cursor-pointer font-semibold">وضع محاكاة سريع للعرض</summary>
              <label className="block text-sm my-3"><input type="checkbox" checked={simulate} onChange={(e) => setSimulate(e.target.checked)} /> استخدام قراءة اختبارية لهذا الرفع</label>
              {simulate && <div className="space-y-3">
                <Input label="اللوحة في المحاكاة" name="simulated_plate" value={plate} onChange={(e) => setPlate(e.target.value)} maxLength={64} required />
                <Input label="الثقة (من 0 إلى 1)" name="simulated_confidence" type="number" min="0" max="1" step="any" value={confidence} onChange={(e) => setConfidence(e.target.value)} required />
                <p className="text-xs text-slate-600">تُطبّق البوابة رسوم العبور الفعلية على المحفظة عند نجاح المطابقة.</p>
              </div>}
            </details>}
          </fieldset>
          <ErrorNotice message={error} />
          <Button type="submit" disabled={busy || !file || !selectedGate}><ScanLine size={16} />{busy ? 'جارٍ الفحص…' : 'فحص اللوحة'}</Button>
        </form>}
      </Card>
      <Card title="نتيجة الفحص">
        {!result ? <p className="text-sm text-slate-500" role="status">{busy ? 'يعالج الخادم الصورة…' : 'تظهر القراءة وقرار البوابة بعد الفحص.'}</p>
          : <div className="space-y-4" aria-live="polite">
            <div className="flex flex-wrap items-center gap-3">
              {result.raw_ocr_text ? <PlateChip plateNumber={result.raw_ocr_text} /> : 'تعذّرت قراءة اللوحة'}
              <StatusBadge status={result.gate_decision} />
              {result.status !== result.gate_decision && <StatusBadge status={result.status} />}
            </div>
            <p>ثقة القراءة · {percent(result.confidence_score)}</p>
            <p className="text-sm text-slate-600">رقم الفحص #{result.id} · زمن المعالجة {Math.round(result.processing_time_ms)} مللي ثانية</p>
            <RecognitionImages record={result} includeResult />
          </div>}
      </Card>
    </div>
  </div>;
}
