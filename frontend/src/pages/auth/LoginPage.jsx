import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, CarFront, ShieldCheck, ArrowLeft } from 'lucide-react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { useApp } from '../../context/AppContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { loginAs } = useApp();

  const [selectedRole, setSelectedRole] = useState('driver');
  const [form, setForm] = useState({
    email: 'ahmed.driver@saree.eg',
    password: 'Password123',
  });
  const [errors, setErrors] = useState({});

  const handleRoleSwitch = (nextRole) => {
    setSelectedRole(nextRole);
    setErrors({});
    setForm({
      email:
        nextRole === 'admin' ? 'admin@saree.eg' : 'ahmed.driver@saree.eg',
      password: 'Password123',
    });
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.email.trim()) {
      nextErrors.email = 'البريد الإلكتروني مطلوب.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'برجاء إدخال بريد إلكتروني صحيح.';
    }

    if (!form.password) {
      nextErrors.password = 'كلمة المرور مطلوبة.';
    } else if (form.password.length < 6) {
      nextErrors.password = 'كلمة المرور يجب ألا تقل عن 6 أحرف.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    loginAs(selectedRole);
    navigate(selectedRole === 'admin' ? '/admin' : '/driver');
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <Badge variant="info">الوضع التجريبي السريع</Badge>
          <h1 className="text-2xl font-extrabold text-slate-900">
            تسجيل الدخول إلى سريع
          </h1>
          <p className="text-sm text-slate-500">
            اختر نوع الحساب للدخول وتجربة لوحة التحكم مباشرة
          </p>
        </div>

        {/* Role Toggle */}
        <div
          className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 rounded-xl border border-slate-200"
          role="tablist"
          aria-label="نوع الحساب"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedRole === 'driver'}
            onClick={() => handleRoleSwitch('driver')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-bold transition-all cursor-pointer ${
              selectedRole === 'driver'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CarFront className="w-4 h-4" />
            <span>حساب سائق</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={selectedRole === 'admin'}
            onClick={() => handleRoleSwitch('admin')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-bold transition-all cursor-pointer ${
              selectedRole === 'admin'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>حساب مدير Admin</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="البريد الإلكتروني"
            name="email"
            type="email"
            icon={Mail}
            dir="ltr"
            placeholder="name@example.com"
            value={form.email}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, email: e.target.value }));
              if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
            }}
            error={errors.email}
            required
          />

          <Input
            label="كلمة المرور"
            name="password"
            type="password"
            icon={Lock}
            dir="ltr"
            placeholder="••••••••"
            value={form.password}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, password: e.target.value }));
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: '' }));
              }
            }}
            error={errors.password}
            required
          />

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">
              بيانات تجريبية جاهزة للاختبار الفوري
            </span>
            <Link
              to="/forgot-password"
              className="font-semibold text-blue-600 hover:text-blue-700"
            >
              نسيت كلمة المرور؟
            </Link>
          </div>

          <Button type="submit" variant="primary" size="lg" className="w-full">
            <span>
              {selectedRole === 'admin'
                ? 'الدخول إلى لوحة المدير'
                : 'الدخول إلى حساب السائق'}
            </span>
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </form>

        <div className="pt-4 border-t border-slate-100 text-center text-sm text-slate-600">
          ليس لديك حساب سائق؟{' '}
          <Link
            to="/register"
            className="font-bold text-blue-600 hover:text-blue-700"
          >
            أنشئ حساباً جديداً
          </Link>
        </div>
      </div>
    </div>
  );
}
