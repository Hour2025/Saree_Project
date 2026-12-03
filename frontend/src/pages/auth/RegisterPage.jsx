import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Lock, ArrowLeft } from 'lucide-react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { authService } from '../../services/authService';
import { errorMessage } from '../../services/presentation';
import { ErrorNotice } from '../../components/common/RequestState';

const EGYPT_PHONE_REGEX = /^01[0125][0-9]{8}$/;

export default function RegisterPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.fullName.trim()) {
      nextErrors.fullName = 'الاسم بالكامل مطلوب.';
    }

    if (!form.email.trim()) {
      nextErrors.email = 'البريد الإلكتروني مطلوب.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'صيغة البريد الإلكتروني غير صحيحة.';
    }

    if (form.phone.trim() && !EGYPT_PHONE_REGEX.test(form.phone.trim())) {
      nextErrors.phone =
        'رقم الموبايل غير صحيح — يجب أن يبدأ بـ 010 أو 011 أو 012 أو 015 ومكون من 11 رقم.';
    }

    if (!form.password) {
      nextErrors.password = 'كلمة المرور مطلوبة.';
    } else if (form.password.length < 8) {
      nextErrors.password = 'كلمة المرور يجب أن تكون 8 أحرف على الأقل.';
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = 'تأكيد كلمة المرور مطلوب.';
    } else if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'كلمتا المرور غير متطابقتين.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy || !validate()) return;
    setBusy(true);
    try {
      await authService.register({ full_name: form.fullName.trim(), email: form.email.trim(),
        phone: form.phone.trim() || null, password: form.password });
      navigate('/login', { replace: true, state: { registered: true, email: form.email.trim() } });
    } catch (err) {
      setErrors({ server: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <Badge variant="success">تسجيل سائق جديد</Badge>
          <h1 className="text-2xl font-extrabold text-slate-900">
            إنشاء حساب في منصة سريع
          </h1>
          <p className="text-sm text-slate-500">
            سجّل بياناتك لإضافة سياراتك وشحن محفظتك الرقمية للعبور الذكي
          </p>
        </div>

        <ErrorNotice message={errors.server} />
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="الاسم بالكامل"
            name="fullName"
            icon={User}
            placeholder="مثال: أحمد محمود عبد الرحمن"
            value={form.fullName}
            onChange={handleChange('fullName')}
            error={errors.fullName}
            required
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="البريد الإلكتروني"
              name="email"
              type="email"
              icon={Mail}
              dir="ltr"
              placeholder="name@example.com"
              value={form.email}
              onChange={handleChange('email')}
              error={errors.email}
              required
            />

            <Input
              label="رقم الموبايل المصري"
              name="phone"
              type="tel"
              icon={Phone}
              dir="ltr"
              placeholder="01012345678"
              maxLength={11}
              value={form.phone}
              onChange={handleChange('phone')}
              error={errors.phone}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="كلمة المرور"
              name="password"
              type="password"
              icon={Lock}
              dir="ltr"
              placeholder="8 أحرف على الأقل"
              value={form.password}
              onChange={handleChange('password')}
              error={errors.password}
              required
            />

            <Input
              label="تأكيد كلمة المرور"
              name="confirmPassword"
              type="password"
              icon={Lock}
              dir="ltr"
              placeholder="أعد إدخال كلمة المرور"
              value={form.confirmPassword}
              onChange={handleChange('confirmPassword')}
              error={errors.confirmPassword}
              required
            />
          </div>

          <Button disabled={busy} type="submit" variant="primary" size="lg" className="w-full">
            <span>إنشاء الحساب والمتابعة</span>
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </form>

        <div className="pt-4 border-t border-slate-100 text-center text-sm text-slate-600">
          لديك حساب بالفعل؟{' '}
          <Link
            to="/login"
            className="font-bold text-blue-600 hover:text-blue-700"
          >
            تسجيل الدخول
          </Link>
        </div>
      </div>
    </div>
  );
}
