import { useEffect, useState } from 'react';
import api from '../services/api';
import { errorMessage } from '../services/presentation';

function ProtectedImage({ path, label }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl;
    api.get(path, { responseType: 'blob', signal: controller.signal }).then((blob) => {
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    }).catch((err) => { if (!controller.signal.aborted) setError(errorMessage(err)); });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);
  return <figure className="rounded-xl border border-slate-200 p-3">
    <figcaption className="text-sm font-semibold mb-2">{label}</figcaption>
    {url ? <img src={url} alt={label} className="h-44 w-full object-contain bg-slate-100 rounded-lg" />
      : <p className="text-sm text-slate-500" role="status">{error || 'جارٍ تحميل الصورة…'}</p>}
  </figure>;
}

export default function RecognitionImages({ record, includeResult = false }) {
  const images = [
    [record.original_image_url, 'صورة المركبة الأصلية'],
    [record.cropped_plate_path && `/api/media/${record.cropped_plate_path}`, 'صورة اللوحة عن قرب'],
  ];
  if (includeResult && record.result_image_path) images.push([`/api/media/${record.result_image_path}`, 'موضع اللوحة في الصورة']);
  return <div className="grid gap-3 sm:grid-cols-2">
    {images.map(([path, label]) => path?.startsWith('/api/media/')
      ? <ProtectedImage key={path} path={path} label={label} />
      : <p key={label} className="p-3 text-sm text-slate-500">{label} غير متاحة.</p>)}
  </div>;
}
