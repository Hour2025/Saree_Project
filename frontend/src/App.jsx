import { useEffect, useState } from 'react';
import axios from 'axios';
import { ShieldCheck, AlertCircle, Loader2, CarFront } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export default function App() {
  const [status, setStatus] = useState('loading');
  const [backendInfo, setBackendInfo] = useState(null);

  useEffect(() => {
    axios
      .get(`${API_URL}/api/health`)
      .then((res) => {
        setBackendInfo(res.data);
        setStatus('connected');
      })
      .catch(() => {
        setStatus('error');
      });
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-white rounded-2xl shadow-2xl p-8 text-center space-y-6">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg">
          <CarFront className="w-9 h-9" />
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-extrabold text-slate-900">
            نظام سريع (Saree&apos;)
          </h1>
          <p className="text-slate-600 text-base">
            المنصة الذكية للدفع الإلكتروني والتعرف التلقائي على لوحات السيارات المصرية
          </p>
        </div>

        <div className="border-t border-slate-100 pt-6">
          {status === 'loading' && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 text-blue-700 text-sm font-semibold">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جاري التحقق من الاتصال بالـ Backend...</span>
            </div>
          )}

          {status === 'connected' && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 text-emerald-700 text-sm font-semibold border border-emerald-200">
              <ShieldCheck className="w-5 h-5" />
              <span>
                الـ Backend متصل وشغال بنجاح (الإصدار {backendInfo?.version})
              </span>
            </div>
          )}

          {status === 'error' && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-50 text-red-700 text-sm font-semibold border border-red-200">
              <AlertCircle className="w-5 h-5" />
              <span>تعذر الاتصال بالـ Backend — تأكد إن سيرفر FastAPI شغال</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}