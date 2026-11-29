import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import LandingPage from './pages/public/LandingPage';
import Button from './components/common/Button';

function ComingSoonAuth({ title }) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-md w-full text-center space-y-4 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-600">
          هنبني شاشة {title} كاملة في الخطوة الجاية ونربطها بقاعدة البيانات والـ JWT.
        </p>
        <Link to="/" className="inline-block">
          <Button variant="outline">الرجوع للرئيسية</Button>
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<ComingSoonAuth title="تسجيل الدخول" />} />
          <Route path="/register" element={<ComingSoonAuth title="إنشاء حساب سائق" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}