import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, CheckCircle2, ArrowRight } from 'lucide-react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('برجاء إدخال البريد الإلكتروني المسجل.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('صيغة البريد الإلكتروني غير صحيحة.');
      return;
    }
    setError('');
    setSent(true);
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <Badge variant="warning">استعادة الحساب</Badge>
          <h1 className="text-2xl font-extrabold text-slate-900">
            نسيت كلمة المرور؟
          </h1>
          <p className="text-sm text-slate-500">
            أدخل بريدك الإلكتروني وسنرسل لك رابطاً لإعادة تعيين كلمة المرور
          </p>
        </div>

        {sent ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <div className="space-y-1">
              <h2 className="text-base font-extrabold text-emerald-900">
                تم إرسال رابط الاستعادة بنجاح
              </h2>
              <p className="text-xs text-emerald-700 leading-relaxed">
                تحقق من صندوق الوارد الخاص بـ{' '}
                <span className="font-bold" dir="ltr">
                  {email}
                </span>{' '}
                واتبع التعليمات لتعيين كلمة مرور جديدة.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 justify-center pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSent(false);
                  setEmail('');
                }}
              >
                إرسال لبريد آخر
              </Button>
              <Link to="/login">
                <Button variant="primary" size="sm" className="w-full">
                  الرجوع لتسجيل الدخول
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="البريد الإلكتروني"
              name="email"
              type="email"
              icon={Mail}
              dir="ltr"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              error={error}
              required
            />

            <Button type="submit" variant="primary" size="lg" className="w-full">
              إرسال رابط إعادة التعيين
            </Button>
          </form>
        )}

        <div className="pt-4 border-t border-slate-100 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-600"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى صفحة تسجيل الدخول</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
