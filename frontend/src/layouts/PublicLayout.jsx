import { Link, NavLink, Outlet } from 'react-router-dom';
import { ChevronsLeft } from 'lucide-react';

export default function PublicLayout() {
  return <div className="min-h-screen flex flex-col bg-white text-slate-900">
    <header className="public-nav"><div className="nav-inner">
      <Link to="/" className="brand-lockup" aria-label="سريع، الرئيسية">
        <span className="brand-mark"><ChevronsLeft size={31} strokeWidth={3}/></span>
        <span>سريع<small lang="en">SAREE’</small></span>
      </Link>
      <nav aria-label="أقسام الصفحة" className="section-nav">
        <a href="/#how-it-works">كيف يعمل؟</a><a href="/#features">المميزات</a><a href="/#pricing">تعريفة البوابات</a>
      </nav>
      <div className="flex items-center gap-2 text-sm font-bold">
        <NavLink className="nav-login" to="/login">تسجيل الدخول</NavLink>
        <NavLink className="nav-register" to="/register">إنشاء حساب</NavLink>
      </div>
    </div></header>
    <main className="flex-1"><Outlet/></main>
    <footer className="bg-slate-950 text-slate-300 py-7"><div className="nav-inner flex-wrap gap-3 text-sm">
      <strong className="text-white">سريع · نظام الدفع الذكي على الطرق السريعة</strong>
      <span>مشروع تخرج جامعي · الرؤية الحاسوبية للّوحات المصرية</span>
    </div></footer>
  </div>;
}
