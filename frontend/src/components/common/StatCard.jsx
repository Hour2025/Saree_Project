/**
 * KPI metric card used in Driver and Admin dashboards.
 */
export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendDirection = 'up',
  accent = 'blue',
  className = '',
}) {
  const accentStyles = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    red: 'bg-red-50 text-red-600 border-red-100',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  const trendStyles = {
    up: 'text-emerald-700 bg-emerald-50',
    down: 'text-red-700 bg-red-50',
    neutral: 'text-slate-600 bg-slate-100',
  };

  return (
    <div
      className={`bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-[0_5px_24px_-14px_#20335445] hover:border-teal-300 transition-all ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-xs font-semibold text-slate-500 truncate">{title}</p>
          <p className="text-3xl tabular-nums font-extrabold text-slate-900 tracking-tight">
            {value}
          </p>
        </div>

        {Icon && (
          <div
            className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
              accentStyles[accent] || accentStyles.blue
            }`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {(subtitle || trend) && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
          {subtitle ? (
            <span className="text-slate-500 truncate">{subtitle}</span>
          ) : (
            <span />
          )}
          {trend && (
            <span
              className={`px-2 py-0.5 rounded-full font-semibold shrink-0 ${
                trendStyles[trendDirection] || trendStyles.neutral
              }`}
            >
              {trend}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
