import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock } from 'lucide-react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { ErrorNotice } from '../../components/common/RequestState';
import { useApp } from '../../context/useApp';
import { errorMessage } from '../../services/presentation';

export default function LoginPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { login, currentUser } = useApp();
  const [email, setEmail] = useState(state?.email || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (currentUser) return <Navigate to={`/${currentUser.role}`} replace />;

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const user = await login({ email: email.trim(), password });
      navigate(`/${user.role}`, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return <div className="min-h-[70vh] grid place-items-center p-4">
    <section className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-8 space-y-6">
      <h1 className="text-2xl font-extrabold text-center">تسجيل الدخول إلى سريع</h1>
      {state?.registered && <p role="status" className="text-emerald-700">تم إنشاء حسابك. سجّل الدخول للمتابعة.</p>}
      {import.meta.env.DEV && <div className="space-y-2 rounded-xl bg-blue-50 p-3">
        <p className="text-xs text-slate-600">املأ بيانات حساب العرض ثم اضغط تسجيل الدخول.</p>
        {[['السائق', 'driver@saree.eg', 'Driver@1234'], ['المدير', 'admin@saree.eg', 'Admin@1234']].map(([label, address, pass]) => (
          <button type="button" key={address} className="block text-sm text-blue-700 font-semibold" onClick={() => {
            setEmail(address); setPassword(pass); setError('');
          }}>{label} · <bdi>{address}</bdi></button>
        ))}
      </div>}
      <form onSubmit={submit} className="space-y-4">
        <Input label="البريد الإلكتروني" name="email" type="email" icon={Mail} dir="ltr" autoComplete="username"
          value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input label="كلمة المرور" name="password" type="password" icon={Lock} dir="ltr" autoComplete="current-password"
          value={password} onChange={(e) => setPassword(e.target.value)} required />
        <ErrorNotice message={error} />
        <Button disabled={busy} type="submit" className="w-full">{busy ? 'جارٍ الدخول…' : 'تسجيل الدخول'}</Button>
      </form>
      <div className="flex justify-between text-sm font-semibold text-blue-700">
        <Link to="/register">إنشاء حساب سائق</Link><Link to="/forgot-password">نسيت كلمة المرور؟</Link>
      </div>
    </section>
  </div>;
}
