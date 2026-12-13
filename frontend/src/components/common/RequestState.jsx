export function ErrorNotice({ message }) {
  return message ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{message}</p> : null;
}

export default function RequestState({ resource }) {
  if (resource.error) return (
    <div className="space-y-2">
      <ErrorNotice message={resource.error} />
      <button type="button" onClick={resource.refresh} className="text-sm font-bold text-blue-700">إعادة المحاولة</button>
    </div>
  );
  return resource.loading ? <p role="status" className="p-4 text-sm text-slate-600">لحظة، بنحمّل بيانات الصفحة…</p> : null;
}
