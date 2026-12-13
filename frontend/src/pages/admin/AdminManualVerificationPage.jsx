import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { useResource } from '../../hooks/useResource';
import { dateTime, percent, errorMessage } from '../../services/presentation';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { StatusBadge } from '../../components/common/StatusBadge';
import RequestState, { ErrorNotice } from '../../components/common/RequestState';
import EmptyState from '../../components/common/EmptyState';
import RecognitionImages from '../../components/RecognitionImages';

function ReviewCard({ review, onResolved }) {
  const [plate, setPlate] = useState(review.corrected_plate || review.original_ai_text || '');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = review.decision === 'PENDING';
  async function resolve(approve) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (approve) await adminService.approve(review.id, plate.trim(), notes.trim() || null);
      else await adminService.reject(review.id, notes.trim() || null);
      onResolved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return <Card title={`مراجعة رقم ${review.id}`} subtitle={dateTime(review.created_at)} headerAction={<StatusBadge status={review.decision} />}>
    <div className="space-y-4">
      <RecognitionImages record={review.recognition} />
      <p>قراءة اللوحة · <strong>{review.original_ai_text || 'غير مقروءة'}</strong> · الثقة {percent(review.recognition.confidence_score)}</p>
      {pending ? <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); resolve(true); }}>
        <Input label="رقم اللوحة المصحح" name={`plate-${review.id}`} maxLength={64} value={plate} onChange={(e) => setPlate(e.target.value)} required />
        <Input label="ملاحظات المراجعة (اختياري)" name={`notes-${review.id}`} value={notes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} />
        <ErrorNotice message={error} />
        <div className="flex gap-2">
          <Button disabled={busy || !plate.trim()} type="submit">اعتماد اللوحة ومحاولة الدفع</Button>
          <Button variant="danger" disabled={busy} onClick={() => resolve(false)}>رفض القراءة</Button>
        </div>
      </form> : <div className="space-y-2">
        {review.corrected_plate && <p>اللوحة المعتمدة · {review.corrected_plate}</p>}
        {review.notes && <p>{review.notes}</p>}
        <StatusBadge status={review.recognition.gate_decision} />
        {review.reviewed_at && <p className="text-xs text-slate-500">{dateTime(review.reviewed_at)}</p>}
      </div>}
    </div>
  </Card>;
}

export default function AdminManualVerificationPage() {
  const { dashboard } = useOutletContext();
  const resource = useResource(adminService.reviews);
  const [history, setHistory] = useState(false);
  if (!resource.data) return <RequestState resource={resource} />;
  const pending = resource.data.filter((row) => row.decision === 'PENDING');
  const rows = history ? resource.data.filter((row) => row.decision !== 'PENDING') : pending;
  return <div className="space-y-6">
    <h1 className="text-2xl font-extrabold">مراجعة صور اللوحات</h1>
    <ol className="workflow-steps">
      <li><b>١</b>راجع الصورة</li><li><b>٢</b>صحّح رقم اللوحة</li><li><b>٣</b>اعتمد الدفع أو ارفض القراءة</li>
    </ol>
    <div className="flex gap-2">
      <Button variant={history ? 'outline' : 'primary'} onClick={() => setHistory(false)}>قيد المراجعة ({pending.length})</Button>
      <Button variant={history ? 'primary' : 'outline'} onClick={() => setHistory(true)}>سجل المراجعات ({resource.data.length - pending.length})</Button>
    </div>
    {!rows.length && <EmptyState title={history ? 'لا توجد مراجعات منتهية' : 'لا توجد قراءات معلّقة'} description={history ? 'تظهر هنا القراءات التي اعتمدتها أو رفضتها.' : 'عندما تحتاج صورة إلى تأكيد، ستظهر هنا لتراجعها قبل الدفع.'} />}
    {rows.map((review) => <ReviewCard key={review.id} review={review} onResolved={() => { resource.refresh(); dashboard.refresh(); }} />)}
  </div>;
}
