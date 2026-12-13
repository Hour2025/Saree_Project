import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Car,
  Wallet,
  ScanLine,
  ReceiptText,
  ShieldAlert,
  BarChart3,
  Bell,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ChevronLeft,
  CarFront,
} from 'lucide-react';
import { useApp } from '../context/useApp';
import { useResource } from '../hooks/useResource';
import { driverService } from '../services/driverService';
import { adminService } from '../services/adminService';
import { errorMessage } from '../services/presentation';
import Notifications from '../components/Notifications';
import { ErrorNotice } from '../components/common/RequestState';

const DRIVER_NAV = [
  { to: '/driver', label: 'لوحة التحكم', icon: LayoutDashboard, end: true },
  { to: '/driver/vehicles', label: 'سياراتي', icon: Car },
  { to: '/driver/wallet', label: 'المحفظة الرقمية', icon: Wallet },
  { to: '/driver/ai-scan', label: 'فحص صورة السيارة', icon: ScanLine },
  { to: '/driver/transactions', label: 'سجل المعاملات', icon: ReceiptText },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'نظرة عامة', icon: LayoutDashboard, end: true },
  { to: '/admin/vehicles', label: 'إدارة السيارات', icon: Car },
  { to: '/admin/reviews', label: 'المراجعة اليدوية', icon: ShieldAlert, showPendingBadge: true },
  { to: '/admin/transactions', label: 'كل المعاملات', icon: ReceiptText },
  { to: '/admin/reports', label: 'التقارير والتحليلات', icon: BarChart3 },
];

export default function DashboardLayout({ portalRole = 'driver' }) {
  const { currentUser, logout } = useApp();
  const { pathname } = useLocation();
  const notifications = useResource(driverService.notifications, pathname);
  const dashboard = useResource(portalRole === 'admin' ? adminService.dashboard : null, pathname);
  const [logoutError, setLogoutError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const initials = currentUser.full_name.split(/\s+/).slice(0, 2).map((word) => word[0]).join('');
  const roleLabel = portalRole === 'admin' ? 'مدير النظام' : 'سائق';

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const navItems = portalRole === 'admin' ? ADMIN_NAV : DRIVER_NAV;
  const pendingReviewCount = dashboard.data?.pending_reviews;
  const unreadCount = notifications.data?.filter((item) => !item.is_read).length;

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } catch (err) {
      setLogoutError(errorMessage(err));
    } finally {
      setLoggingOut(false);
    }
  };

  const renderNavLinks = (onItemClick) => (
    <nav className="space-y-2 px-3">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            aria-label={item.label}
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onItemClick}
            className={({ isActive }) =>
              `flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl text-sm font-bold transition-all ${
                isActive
                  ? 'bg-gradient-to-l from-rose-600/90 to-red-600/80 text-white shadow-[0_10px_28px_rgba(225,29,72,0.4)] ring-1 ring-inset ring-white/25'
                  : 'text-white/65 hover:bg-white/[0.07] hover:text-white'
              }`
            }
          >
            <div className="flex items-center gap-3 min-w-0">
              <Icon className="w-5 h-5 shrink-0" />
              {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
            </div>
            {!sidebarCollapsed && item.showPendingBadge && pendingReviewCount > 0 && (
              <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-amber-400 text-slate-950">
                {pendingReviewCount}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div
      className="min-h-screen text-slate-100 flex"
      style={{
        backgroundColor: '#07070c',
        backgroundImage:
          'radial-gradient(ellipse 55% 45% at 80% 10%, rgba(225,29,72,0.16), transparent 60%), radial-gradient(ellipse 45% 40% at 10% 90%, rgba(249,115,22,0.10), transparent 60%)',
      }}
    >
      {/* Desktop Glass Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-white/[0.03] backdrop-blur-2xl text-white border-l border-white/10 transition-all duration-200 shrink-0 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-20' : 'w-68'
        }`}
      >
        <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-600 to-red-700 text-white flex items-center justify-center shrink-0 shadow-[0_8px_20px_rgba(225,29,72,0.4)]">
              <CarFront className="w-5 h-5" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <span className="text-lg font-black block leading-none">سريع</span>
                <span className="text-[11px] text-white/55 truncate block mt-0.5">
                  {portalRole === 'admin' ? 'بوابة الإدارة' : 'بوابة السائق'}
                </span>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={sidebarCollapsed ? 'توسيع القائمة' : 'طي القائمة'}
            className="p-1.5 rounded-xl text-white/55 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            {sidebarCollapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex-1 py-5 overflow-y-auto">{renderNavLinks()}</div>

        <div className="p-3 border-t border-white/10 space-y-2">
          {!sidebarCollapsed && (
            <div className="px-3 py-2.5 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-400/30 flex items-center justify-center text-xs font-extrabold shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{currentUser.full_name}</p>
                <p className="text-[11px] text-white/55 truncate">{roleLabel}</p>
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl text-sm font-bold text-rose-300 hover:text-white hover:bg-rose-500/20 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>تسجيل الخروج</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#0c0c14] text-white h-full flex flex-col border-l border-white/10 shadow-2xl">
            <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between">
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center">
                  <CarFront className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-lg font-black block leading-none">سريع</span>
                  <span className="text-[11px] text-white/55">
                    {portalRole === 'admin' ? 'بوابة الإدارة' : 'بوابة السائق'}
                  </span>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="إغلاق القائمة"
                className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 py-5 overflow-y-auto">{renderNavLinks(() => setMobileMenuOpen(false))}</div>
            <div className="p-4 border-t border-white/10 space-y-3">
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold text-rose-300 bg-rose-500/15 hover:bg-rose-500/25 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-[#0a0a12]/75 backdrop-blur-2xl border-b border-white/10">
          <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="فتح القائمة الجانبية"
                className="lg:hidden p-2 rounded-xl border border-white/15 text-white hover:bg-white/10 cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              <span className="hidden md:inline-flex px-3 py-1 rounded-full text-xs font-bold bg-white/10 border border-white/15 text-rose-200">
                {roleLabel}
              </span>

              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    if (!notifOpen) notifications.refresh();
                    setNotifOpen(!notifOpen);
                  }}
                  aria-label="الإشعارات"
                  className="relative p-2.5 rounded-xl border border-white/15 bg-white/[0.06] text-white/80 hover:text-white hover:border-rose-400/40 transition-colors cursor-pointer"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -left-1 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute left-0 mt-2 w-80 max-w-[calc(100vw-5rem)] sm:w-96 bg-white text-slate-900 border border-slate-200 rounded-2xl shadow-2xl overflow-hidden z-50">
                    <div className="max-h-80 overflow-y-auto">
                      <Notifications resource={notifications} />
                    </div>
                  </div>
                )}
              </div>

              <div className="hidden sm:flex items-center gap-2.5 pr-2 border-r border-white/15">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-600 to-red-700 text-white text-xs font-extrabold flex items-center justify-center">
                  {initials}
                </div>
                <div className="text-right hidden xl:block">
                  <p className="text-xs font-bold text-white leading-tight">{currentUser.full_name}</p>
                  <p className="text-[11px] text-white/55">{currentUser.email}</p>
                </div>
              </div>

              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                title="تسجيل الخروج"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 bg-white/[0.05] text-xs font-bold text-white/80 hover:bg-rose-500/20 hover:text-rose-200 hover:border-rose-400/40 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">خروج</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <ErrorNotice message={logoutError} />
          <Outlet context={{ notifications, dashboard }} />
        </main>
      </div>
    </div>
  );
}