import Badge from './Badge';

const STATUS_MAP = {
  SUCCESS: { label: 'مكتملة بنجاح', variant: 'success' },
  FAILED: { label: 'مرفوضة / فاشلة', variant: 'danger' },
  PENDING_REVIEW: { label: 'قيد المراجعة PENDING_REVIEW', variant: 'warning' },
  PENDING: { label: 'معلّقة', variant: 'warning' },
  APPROVED: { label: 'تم الاعتماد', variant: 'success' },
  REJECTED: { label: 'مرفوضة', variant: 'danger' },
  AUTO_MATCHED: { label: 'تمت المطابقة', variant: 'success' },
  UNKNOWN_VEHICLE: { label: 'مركبة غير مسجلة', variant: 'danger' },
  DUPLICATE_BLOCKED: { label: 'تم منع الخصم المكرر', variant: 'warning' },
  OPEN: { label: 'البوابة مفتوحة OPEN', variant: 'success' },
  CLOSED: { label: 'البوابة مغلقة CLOSED', variant: 'danger' },
};

/**
 * Unified status badge renderer for transactions, gate states, and review items.
 */
export function StatusBadge({ status, className = '' }) {
  const config = STATUS_MAP[status] || {
    label: status,
    variant: 'neutral',
  };
  return (
    <Badge variant={config.variant} className={className}>
      {config.label}
    </Badge>
  );
}

/**
 * Stylized Egyptian License Plate pill for consistent display across tables & cards.
 */
export function PlateChip({ plateNumber, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white overflow-hidden shadow-2xs ${className}`}
    >
      <span className="bg-blue-600 text-white text-[10px] font-bold px-1.5 py-1 leading-none">
        مصر
      </span>
      <span className="px-2 py-0.5 text-xs font-extrabold text-slate-900 tracking-wide">
        {plateNumber}
      </span>
    </span>
  );
}
