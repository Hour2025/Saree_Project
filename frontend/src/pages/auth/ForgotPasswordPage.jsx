import { Link } from 'react-router-dom';
import Card from '../../components/common/Card';

export default function ForgotPasswordPage() {
  return <div className="max-w-md mx-auto my-16 px-4">
    <Card title="استعادة كلمة المرور">
      <p className="text-slate-600 mb-4">استعادة كلمة المرور غير متاحة حاليًا. تواصل مع مسؤول النظام للمساعدة في الوصول إلى حسابك.</p>
      <Link className="font-bold text-blue-700" to="/login">العودة إلى تسجيل الدخول</Link>
    </Card>
  </div>;
}
