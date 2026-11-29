import { Inbox } from 'lucide-react';

/**
 * Clean EmptyState placeholder for tables, queues, and filtered lists.
 */
export default function EmptyState({
  icon: Icon = Inbox,
  title = 'لا توجد بيانات حالياً',
  description = 'لم يتم العثور على نتائج مطابقة لخيارات البحث أو التصفية الحالية.',
  action,
  className = '',
}) {
  return (
    <div
      className={`text-center py-12 px-6 bg-slate-50/60 border border-dashed border-slate-200 rounded-2xl ${className}`}
    >
      <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mb-3">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-bold text-slate-900">{title}</h3>
      <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
