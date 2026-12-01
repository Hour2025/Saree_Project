/**
 * Reusable surface Card container matching Saree' dashboard tokens.
 */
export default function Card({
  title,
  subtitle,
  headerAction,
  children,
  className = '',
  bodyClassName = '',
  noPadding = false,
}) {
  return (
    <div
      className={`bg-white border border-slate-200 rounded-2xl shadow-sm ${className}`}
    >
      {(title || subtitle || headerAction) && (
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            {title && (
              <h2 className="text-base font-bold text-slate-900">{title}</h2>
            )}
            {subtitle && (
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            )}
          </div>
          {headerAction && <div>{headerAction}</div>}
        </div>
      )}

      <div className={`${noPadding ? '' : 'p-6'} ${bodyClassName}`}>
        {children}
      </div>
    </div>
  );
}
