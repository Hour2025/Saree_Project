import { useState } from 'react';
import { driverService } from '../services/driverService';
import { dateTime, errorMessage } from '../services/presentation';
import RequestState, { ErrorNotice } from './common/RequestState';

export default function Notifications({ resource }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!resource.data) return <RequestState resource={resource} />;
  const unread = resource.data.filter((item) => !item.is_read);
  async function mark(items) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const results = await Promise.allSettled(items.map(({ id }) => driverService.markRead(id)));
      const failure = results.find((result) => result.status === 'rejected');
      if (failure) setError(errorMessage(failure.reason));
      resource.refresh();
    } finally {
      setBusy(false);
    }
  }
  return <div className="space-y-3 p-3">
    <ErrorNotice message={error} />
    {unread.length > 0 && <button type="button" disabled={busy} onClick={() => mark(unread)}
      className="text-xs font-bold text-blue-700">تحديد الكل كمقروء ({unread.length})</button>}
    {resource.data.length === 0 && <p className="text-sm text-slate-500">لا توجد إشعارات حتى الآن.</p>}
    {resource.data.map((item) => <button key={item.id} type="button" disabled={busy || item.is_read}
      onClick={() => mark([item])} className={`w-full text-right p-3 rounded-xl border ${item.is_read ? 'bg-slate-50 border-slate-200' : 'bg-blue-50 border-blue-200'}`}>
      <strong className="text-sm">{item.title}</strong>
      <p className="text-xs text-slate-600 my-1">{item.message}</p>
      <time className="text-xs text-slate-500">{dateTime(item.created_at)}</time>
    </button>)}
  </div>;
}
