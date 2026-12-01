import { Link, Outlet } from 'react-router-dom';
import { CarFront } from 'lucide-react';
import Button from '../components/common/Button';

export default function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* شريط التنقل العلوي Navbar */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <CarFront className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-extrabold text-slate-900 block leading-none">
                سريع
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                Saree&apos; Smart Tolls
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#how-it-works" className="hover:text-blue-600 transition-colors">
              كيف يعمل؟
            </a>
            <a href="#features" className="hover:text-blue-600 transition-colors">
              المميزات
            </a>
            <a href="#pricing" className="hover:text-blue-600 transition-colors">
              تعريفة البوابات
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link to="/login">
              <Button variant="ghost" size="sm">
                تسجيل الدخول
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="primary" size="sm">
                إنشاء حساب
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* محتوى الصفحة */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* الفوتر Footer */}
      <footer className="bg-slate-950 text-slate-400 py-8 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-2 text-white font-bold">
            <CarFront className="w-5 h-5 text-blue-500" />
            <span>سريع (Saree&apos;) — نظام الدفع الذكي على الطرق السريعة</span>
          </div>
          <p>مشروع تخرج جامعي • الذكاء الاصطناعي والرؤية الحاسوبية (ANPR)</p>
        </div>
      </footer>
    </div>
  );
}