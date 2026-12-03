export const vehicleTypes = {
  sedan: 'سيارة ملاكي', microbus: 'ميكروباص', light_truck: 'نقل خفيف', heavy_truck: 'نقل ثقيل',
};
export const paymentStatuses = { SUCCESS: 'ناجحة', FAILED: 'فاشلة', PENDING: 'معلّقة' };
export const transactionLabel = (row) => row.transaction_type === 'TOP_UP' ? 'شحن المحفظة' : 'رسوم عبور';
export const dateTime = (value) => new Date(value).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' });
export const percent = (value) => value == null ? '—' : value.toLocaleString('ar-EG', { style: 'percent', maximumFractionDigits: 1 });

// Accept the common digit and letter variants used on Egyptian plates.
export function searchText(value) {
  return String(value ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, '')
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
}

const messages = {
  'Invalid or expired credentials': 'البريد الإلكتروني أو كلمة المرور غير صحيحة، أو انتهت صلاحية الجلسة.',
  'Email already registered': 'البريد الإلكتروني مسجّل بالفعل.',
  'Vehicle registration conflicts with an existing record': 'هذه اللوحة مسجّلة بالفعل.',
  'Amount exceeds wallet capacity': 'يتجاوز المبلغ الحد الأقصى لرصيد المحفظة.',
  'Amount must be a positive currency amount': 'أدخل مبلغًا موجبًا بحد أقصى منزلتين عشريتين.',
  'This vehicle belongs to another driver': 'هذه المركبة مسجّلة باسم سائق آخر.',
  'No fee configured for this vehicle type': 'لم تُحدّد تعريفة لهذا النوع عند البوابة المختارة.',
  'Review has already been decided': 'اتُخذ قرار بشأن هذه المراجعة بالفعل.',
  'Image exceeds the upload size limit': 'حجم الصورة أكبر من الحد المسموح.',
  'Image exceeds the pixel limit': 'أبعاد الصورة أكبر من الحد المسموح.',
  'Invalid JPEG, PNG or WebP image': 'اختر صورة سليمة بصيغة JPEG أو PNG أو WebP.',
  'Simulated recognition is disabled': 'المحاكاة غير متاحة على هذا الخادم.',
  'date_from must precede or equal date_to': 'يجب أن يسبق تاريخ البداية تاريخ النهاية أو يساويه.',
};

const fields = { full_name: 'الاسم', email: 'البريد الإلكتروني', password: 'كلمة المرور', phone: 'رقم الهاتف',
  amount: 'المبلغ', plate_number: 'رقم اللوحة', corrected_plate: 'اللوحة المصححة', model: 'الموديل',
  color: 'اللون', owner_id: 'مالك المركبة', notes: 'الملاحظات' };

export function errorMessage(error) {
  const response = error?.response;
  if (!response) return 'تعذّر الاتصال بالخادم. تحقق من الاتصال ثم أعد المحاولة.';
  const detail = response.data?.detail;
  if (typeof detail === 'string') {
    if (messages[detail]) return messages[detail];
    if (/[\u0600-\u06ff]/.test(detail)) return detail;
  }
  if (Array.isArray(detail) && detail.length) {
    const issue = detail[0];
    const field = fields[issue.loc?.at(-1)] || 'الحقل';
    if (issue.type === 'string_too_short') return `الحد الأدنى لحقل ${field} هو ${issue.ctx.min_length} أحرف.`;
    if (issue.type === 'string_too_long') return `الحد الأقصى لحقل ${field} هو ${issue.ctx.max_length} حرفًا.`;
    if (issue.msg?.includes('72 UTF-8 bytes')) return 'يجب ألا تتجاوز كلمة المرور 72 بايت بترميز UTF-8.';
    return `تحقق من القيمة المدخلة في حقل ${field}.`;
  }
  return ({ 403: 'ليس لديك صلاحية لتنفيذ هذا الإجراء.', 404: 'تعذّر العثور على السجل المطلوب.',
    409: 'تعارض الطلب مع البيانات الحالية. حدّث الصفحة وحاول مجددًا.',
    422: 'تعذّر قبول هذه البيانات. راجع القيم المدخلة.' })[response.status] || 'تعذّر إتمام الطلب. أعد المحاولة.';
}
