/**
 * Centralized Mock Data & Domain Constants for Saree' (سريع) Frontend Demo Mode.
 * Phase 10 will replace these datasets with live FastAPI Axios service calls.
 */

export const VEHICLE_TYPES = [
  {
    id: 'sedan',
    label: 'سيارة ملاكي',
    enLabel: 'Sedan',
    fee: 20,
  },
  {
    id: 'microbus',
    label: 'ميكروباص / ميني باص',
    enLabel: 'Microbus',
    fee: 30,
  },
  {
    id: 'light_truck',
    label: 'نقل خفيف / ربع ونص نقل',
    enLabel: 'Light Truck',
    fee: 40,
  },
  {
    id: 'heavy_truck',
    label: 'نقل ثقيل / تريلا',
    enLabel: 'Heavy Truck',
    fee: 75,
  },
];

export const VEHICLE_FEE_MAP = VEHICLE_TYPES.reduce((acc, item) => {
  acc[item.label] = item.fee;
  return acc;
}, {});

export function getFeeByVehicleType(vehicleType) {
  return VEHICLE_FEE_MAP[vehicleType] ?? 20;
}

export const TOLL_GATES = [
  'بوابة طريق مصر - إسكندرية الصحراوي',
  'بوابة طريق القاهرة - السخنة',
  'بوابة محور 26 يوليو',
  'بوابة الطريق الدائري الإقليمي',
  'بوابة طريق القاهرة - الإسماعيلية الصحراوي',
];

export const DEMO_USERS = {
  driver: {
    id: 'USR-DRV-01',
    role: 'driver',
    name: 'أحمد محمود عبد الرحمن',
    email: 'ahmed.driver@saree.eg',
    phone: '01012345678',
    avatarInitials: 'أم',
    roleLabel: 'حساب سائق',
  },
  admin: {
    id: 'USR-ADM-01',
    role: 'admin',
    name: 'م. كريم طارق حسن',
    email: 'admin@saree.eg',
    phone: '01098765432',
    avatarInitials: 'كت',
    roleLabel: 'مدير النظام (Admin)',
  },
};

export const INITIAL_DRIVER_VEHICLES = [
  {
    id: 'VEH-101',
    plateNumber: 'أ ب ج ١٢٣٤',
    vehicleType: 'سيارة ملاكي',
    fee: 20,
    color: 'أبيض لؤلؤي',
    model: 'هيونداي إلنترا 2023',
    ownerId: 'USR-DRV-01',
    ownerName: 'أحمد محمود عبد الرحمن',
    status: 'نشطة',
    createdAt: '2026-09-12',
  },
  {
    id: 'VEH-102',
    plateNumber: 'س ص ع ٥٦٧٨',
    vehicleType: 'ميكروباص / ميني باص',
    fee: 30,
    color: 'فضي',
    model: 'تويوتا هايس 2022',
    ownerId: 'USR-DRV-01',
    ownerName: 'أحمد محمود عبد الرحمن',
    status: 'نشطة',
    createdAt: '2026-10-04',
  },
];

export const INITIAL_ADMIN_VEHICLES = [
  ...INITIAL_DRIVER_VEHICLES,
  {
    id: 'VEH-103',
    plateNumber: 'د هـ و ٩٠١٢',
    vehicleType: 'نقل خفيف / ربع ونص نقل',
    fee: 40,
    color: 'أبيض',
    model: 'شيفروليه دبابة 2024',
    ownerId: 'USR-DRV-02',
    ownerName: 'محمود مصطفى الشاذلي',
    status: 'نشطة',
    createdAt: '2026-10-18',
  },
  {
    id: 'VEH-104',
    plateNumber: 'م ن ي ٣٤١٢',
    vehicleType: 'نقل ثقيل / تريلا',
    fee: 75,
    color: 'أزرق داكن',
    model: 'مرسيدس أكتروس 2021',
    ownerId: 'USR-DRV-03',
    ownerName: 'شركة النيل للنقل اللوجستي',
    status: 'نشطة',
    createdAt: '2026-10-25',
  },
  {
    id: 'VEH-105',
    plateNumber: 'ق ك ل ٧٧٨١',
    vehicleType: 'سيارة ملاكي',
    fee: 20,
    color: 'رمادي ميتاليك',
    model: 'كيا سبورتاج 2024',
    ownerId: 'USR-DRV-04',
    ownerName: 'سارة عادل إبراهيم',
    status: 'نشطة',
    createdAt: '2026-11-02',
  },
  {
    id: 'VEH-106',
    plateNumber: 'ط ظ ع ٢٢٩٠',
    vehicleType: 'نقل خفيف / ربع ونص نقل',
    fee: 40,
    color: 'أحمر',
    model: 'إيسوزو NKR 2020',
    ownerId: 'USR-DRV-05',
    ownerName: 'خالد سعيد جابر',
    status: 'موقوفة مؤقتاً',
    createdAt: '2026-11-10',
  },
];

export const INITIAL_WALLET_BALANCE = 245;

export const INITIAL_WALLET_HISTORY = [
  {
    id: 'WLT-501',
    type: 'TOPUP',
    title: 'شحن المحفظة (بطاقة بنكية)',
    amount: 200,
    date: '2026-11-28 04:15 م',
    status: 'SUCCESS',
    reference: 'PAY-998120',
  },
  {
    id: 'WLT-502',
    type: 'TOLL_PAYMENT',
    title: 'رسوم عبور - بوابة طريق مصر - إسكندرية الصحراوي',
    plateNumber: 'أ ب ج ١٢٣٤',
    amount: -20,
    date: '2026-11-29 09:42 ص',
    status: 'SUCCESS',
    reference: 'TXN-2026-8841',
  },
  {
    id: 'WLT-503',
    type: 'TOLL_PAYMENT',
    title: 'رسوم عبور - بوابة طريق القاهرة - السخنة',
    plateNumber: 'س ص ع ٥٦٧٨',
    amount: -30,
    date: '2026-11-27 02:10 م',
    status: 'SUCCESS',
    reference: 'TXN-2026-8812',
  },
  {
    id: 'WLT-504',
    type: 'TOLL_PAYMENT',
    title: 'محاولة عبور - بوابة محور 26 يوليو (رصيد غير كافٍ وقتها)',
    plateNumber: 'أ ب ج ١٢٣٤',
    amount: 20,
    date: '2026-11-24 08:05 م',
    status: 'FAILED',
    reference: 'TXN-2026-8765',
  },
  {
    id: 'WLT-505',
    type: 'TOPUP',
    title: 'شحن المحفظة (فوري)',
    amount: 150,
    date: '2026-11-25 11:20 ص',
    status: 'SUCCESS',
    reference: 'FAWRY-44109',
  },
];

export const INITIAL_TRANSACTIONS = [
  {
    id: 'TXN-2026-8841',
    ownerId: 'USR-DRV-01',
    ownerName: 'أحمد محمود عبد الرحمن',
    plateNumber: 'أ ب ج ١٢٣٤',
    tollGate: 'بوابة طريق مصر - إسكندرية الصحراوي',
    vehicleType: 'سيارة ملاكي',
    fee: 20,
    date: '2026-11-29 09:42 ص',
    isoDate: '2026-11-29',
    status: 'SUCCESS',
    gateStatus: 'OPEN',
    confidence: 98,
    paymentMethod: 'المحفظة الرقمية',
    notes: 'تم التعرف على اللوحة وخصم الرسوم وفتح البوابة تلقائياً.',
  },
  {
    id: 'TXN-2026-8840',
    ownerId: 'USR-DRV-03',
    ownerName: 'شركة النيل للنقل اللوجستي',
    plateNumber: 'م ن ي ٣٤١٢',
    tollGate: 'بوابة الطريق الدائري الإقليمي',
    vehicleType: 'نقل ثقيل / تريلا',
    fee: 75,
    date: '2026-11-29 09:18 ص',
    isoDate: '2026-11-29',
    status: 'SUCCESS',
    gateStatus: 'OPEN',
    confidence: 95,
    paymentMethod: 'المحفظة الرقمية',
    notes: 'مرور شاحنة نقل ثقيل مسجلة.',
  },
  {
    id: 'TXN-2026-8839',
    ownerId: 'USR-DRV-01',
    ownerName: 'أحمد محمود عبد الرحمن',
    plateNumber: 'س ص ع ٥٦٧٨',
    tollGate: 'بوابة محور 26 يوليو',
    vehicleType: 'ميكروباص / ميني باص',
    fee: 30,
    date: '2026-11-29 08:50 ص',
    isoDate: '2026-11-29',
    status: 'PENDING_REVIEW',
    gateStatus: 'PENDING_REVIEW',
    confidence: 71,
    paymentMethod: 'معلق لحين المراجعة',
    notes: 'إضاءة منخفضة تسببت في انخفاض نسبة الثقة، محولة للمراجعة اليدوية.',
  },
  {
    id: 'TXN-2026-8832',
    ownerId: 'USR-DRV-02',
    ownerName: 'محمود مصطفى الشاذلي',
    plateNumber: 'د هـ و ٩٠١٢',
    tollGate: 'بوابة طريق القاهرة - الإسماعيلية الصحراوي',
    vehicleType: 'نقل خفيف / ربع ونص نقل',
    fee: 40,
    date: '2026-11-28 06:30 م',
    isoDate: '2026-11-28',
    status: 'SUCCESS',
    gateStatus: 'OPEN',
    confidence: 93,
    paymentMethod: 'المحفظة الرقمية',
    notes: 'تم الدفع بنجاح.',
  },
  {
    id: 'TXN-2026-8824',
    ownerId: 'USR-DRV-05',
    ownerName: 'خالد سعيد جابر',
    plateNumber: 'ط ظ ع ٢٢٩٠',
    tollGate: 'بوابة طريق القاهرة - السخنة',
    vehicleType: 'نقل خفيف / ربع ونص نقل',
    fee: 40,
    date: '2026-11-28 03:12 م',
    isoDate: '2026-11-28',
    status: 'FAILED',
    gateStatus: 'CLOSED',
    confidence: 91,
    paymentMethod: 'المحفظة الرقمية',
    notes: 'رصيد المحفظة غير كافٍ أو المركبة موقوفة مؤقتاً.',
  },
  {
    id: 'TXN-2026-8812',
    ownerId: 'USR-DRV-01',
    ownerName: 'أحمد محمود عبد الرحمن',
    plateNumber: 'س ص ع ٥٦٧٨',
    tollGate: 'بوابة طريق القاهرة - السخنة',
    vehicleType: 'ميكروباص / ميني باص',
    fee: 30,
    date: '2026-11-27 02:10 م',
    isoDate: '2026-11-27',
    status: 'SUCCESS',
    gateStatus: 'OPEN',
    confidence: 96,
    paymentMethod: 'المحفظة الرقمية',
    notes: 'مرور سلس عبر الحارة السريعة.',
  },
  {
    id: 'TXN-2026-8799',
    ownerId: 'USR-DRV-04',
    ownerName: 'سارة عادل إبراهيم',
    plateNumber: 'ق ك ل ٧٧٨١',
    tollGate: 'بوابة طريق مصر - إسكندرية الصحراوي',
    vehicleType: 'سيارة ملاكي',
    fee: 20,
    date: '2026-11-27 11:05 ص',
    isoDate: '2026-11-27',
    status: 'PENDING_REVIEW',
    gateStatus: 'PENDING_REVIEW',
    confidence: 68,
    paymentMethod: 'معلق لحين المراجعة',
    notes: 'وجود أتربة على الحرف الأخير من اللوحة.',
  },
  {
    id: 'TXN-2026-8765',
    ownerId: 'USR-DRV-01',
    ownerName: 'أحمد محمود عبد الرحمن',
    plateNumber: 'أ ب ج ١٢٣٤',
    tollGate: 'بوابة محور 26 يوليو',
    vehicleType: 'سيارة ملاكي',
    fee: 20,
    date: '2026-11-24 08:05 م',
    isoDate: '2026-11-24',
    status: 'FAILED',
    gateStatus: 'CLOSED',
    confidence: 94,
    paymentMethod: 'المحفظة الرقمية',
    notes: 'تعذر الخصم لعدم كفاية الرصيد وقت المرور.',
  },
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'NTF-1',
    role: 'driver',
    title: 'تم خصم رسوم الكارتة بنجاح',
    message: 'تم خصم 20 ج.م للسيارة (أ ب ج ١٢٣٤) عند بوابة طريق مصر - إسكندرية الصحراوي.',
    time: 'منذ 15 دقيقة',
    read: false,
    type: 'success',
  },
  {
    id: 'NTF-2',
    role: 'driver',
    title: 'حالة قيد المراجعة اليدوية',
    message: 'مرور السيارة (س ص ع ٥٦٧٨) عند محور 26 يوليو قيد مراجعة المشرف لضعف الإضاءة.',
    time: 'منذ ساعة',
    read: false,
    type: 'warning',
  },
  {
    id: 'NTF-3',
    role: 'driver',
    title: 'تم شحن المحفظة بنجاح',
    message: 'تم إضافة 200 ج.م إلى رصيد محفظتك الرقمية.',
    time: 'أمس',
    read: true,
    type: 'info',
  },
  {
    id: 'NTF-4',
    role: 'admin',
    title: '3 حالات بانتظار المراجعة اليدوية',
    message: 'يوجد قراءات لوحات بنسبة ثقة أقل من 75% تحتاج اعتماد المشرف.',
    time: 'منذ 10 دقائق',
    read: false,
    type: 'warning',
  },
  {
    id: 'NTF-5',
    role: 'admin',
    title: 'تنبيه بوابة الطريق الدائري الإقليمي',
    message: 'ارتفاع كثافة مرور سيارات النقل الثقيل بنسبة 18% خلال الساعة الماضية.',
    time: 'منذ 45 دقيقة',
    read: false,
    type: 'info',
  },
];

/**
 * Generates clean inline SVG data URIs representing Egyptian vehicle camera captures
 * and cropped ANPR license plates so previews always render crisply offline.
 */
function buildVehiclePreviewSvg(plateText, bgColor, vehicleLabel, blurTag) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="280" viewBox="0 0 520 280">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0f172a"/>
        <stop offset="100%" stop-color="#1e293b"/>
      </linearGradient>
    </defs>
    <rect width="520" height="280" fill="url(#sky)"/>
    <rect x="0" y="195" width="520" height="85" fill="#334155"/>
    <line x1="0" y1="238" x2="520" y2="238" stroke="#94a3b8" stroke-dasharray="18 14" stroke-width="3"/>
    <g transform="translate(115, 58)">
      <rect x="20" y="34" width="250" height="92" rx="18" fill="${bgColor}" stroke="#cbd5e1" stroke-width="3"/>
      <path d="M55 34 L90 6 L200 6 L235 34 Z" fill="#475569" stroke="#cbd5e1" stroke-width="2"/>
      <circle cx="48" cy="78" r="12" fill="#fde047"/>
      <circle cx="242" cy="78" r="12" fill="#fde047"/>
      <rect x="85" y="72" width="120" height="40" rx="5" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>
      <rect x="85" y="72" width="120" height="11" rx="3" fill="#2563eb"/>
      <text x="145" y="102" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#0f172a" text-anchor="middle">${plateText}</text>
    </g>
    <rect x="182" y="122" width="156" height="58" rx="6" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="6 4"/>
    <text x="16" y="26" font-family="Arial, sans-serif" font-size="12" fill="#38bdf8">CAM-ANPR-04 • ${vehicleLabel}</text>
    <text x="504" y="26" font-family="Arial, sans-serif" font-size="11" fill="#fbbf24" text-anchor="end">${blurTag}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function buildPlateCropSvg(plateText, headerColor = '#2563eb') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="130" viewBox="0 0 320 130">
    <rect width="320" height="130" rx="12" fill="#f8fafc" stroke="#0f172a" stroke-width="4"/>
    <rect x="4" y="4" width="312" height="36" rx="8" fill="${headerColor}"/>
    <text x="90" y="28" font-family="Arial, sans-serif" font-size="15" font-weight="bold" fill="#ffffff" text-anchor="middle">EGYPT</text>
    <text x="235" y="28" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#ffffff" text-anchor="middle">مصر</text>
    <line x1="160" y1="40" x2="160" y2="126" stroke="#cbd5e1" stroke-width="2"/>
    <text x="160" y="95" font-family="Arial, sans-serif" font-size="30" font-weight="bold" fill="#0f172a" text-anchor="middle">${plateText}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const INITIAL_MANUAL_REVIEWS = [
  {
    id: 'REV-301',
    transactionId: 'TXN-2026-8839',
    tollGate: 'بوابة محور 26 يوليو',
    vehicleType: 'ميكروباص / ميني باص',
    fee: 30,
    capturedAt: '2026-11-29 08:50 ص',
    aiExtractedText: 'س ص ع ٥٦٧؟',
    suggestedPlate: 'س ص ع ٥٦٧٨',
    confidence: 71,
    reason: 'وهج مصابيح ليلية على الرقم الأخير من اللوحة',
    status: 'PENDING',
    originalImage: buildVehiclePreviewSvg('س ص ع ٥٦٧٨', '#64748b', 'Microbus', 'Low Light • 71%'),
    croppedPlateImage: buildPlateCropSvg('س ص ع ٥٦٧٨', '#f97316'),
  },
  {
    id: 'REV-302',
    transactionId: 'TXN-2026-8799',
    tollGate: 'بوابة طريق مصر - إسكندرية الصحراوي',
    vehicleType: 'سيارة ملاكي',
    fee: 20,
    capturedAt: '2026-11-27 11:05 ص',
    aiExtractedText: 'ق ؟ ل ٧٧٨١',
    suggestedPlate: 'ق ك ل ٧٧٨١',
    confidence: 68,
    reason: 'أتربة خفيفة تغطي حرف الكاف',
    status: 'PENDING',
    originalImage: buildVehiclePreviewSvg('ق ك ل ٧٧٨١', '#334155', 'Sedan', 'Dust Blur • 68%'),
    croppedPlateImage: buildPlateCropSvg('ق ك ل ٧٧٨١', '#2563eb'),
  },
  {
    id: 'REV-303',
    transactionId: 'TXN-2026-8845',
    tollGate: 'بوابة الطريق الدائري الإقليمي',
    vehicleType: 'نقل ثقيل / تريلا',
    fee: 75,
    capturedAt: '2026-11-29 10:12 ص',
    aiExtractedText: 'م ن ي ٣٤١؟',
    suggestedPlate: 'م ن ي ٣٤١٢',
    confidence: 64,
    reason: 'زاوية تصوير مائلة لشاحنة النقل الثقيل',
    status: 'PENDING',
    originalImage: buildVehiclePreviewSvg('م ن ي ٣٤١٢', '#1e3a8a', 'Heavy Truck', 'Angle Tilt • 64%'),
    croppedPlateImage: buildPlateCropSvg('م ن ي ٣٤١٢', '#dc2626'),
  },
  {
    id: 'REV-298',
    transactionId: 'TXN-2026-8750',
    tollGate: 'بوابة طريق القاهرة - السخنة',
    vehicleType: 'سيارة ملاكي',
    fee: 20,
    capturedAt: '2026-11-26 05:22 م',
    aiExtractedText: 'أ ب ج ١٢٣؟',
    correctedPlate: 'أ ب ج ١٢٣٤',
    confidence: 73,
    reason: 'ضباب خفيف على الطريق',
    status: 'APPROVED',
    reviewedBy: 'م. كريم طارق حسن',
    reviewedAt: '2026-11-26 05:28 م',
    originalImage: buildVehiclePreviewSvg('أ ب ج ١٢٣٤', '#475569', 'Sedan', 'Verified'),
    croppedPlateImage: buildPlateCropSvg('أ ب ج ١٢٣٤', '#2563eb'),
  },
  {
    id: 'REV-297',
    transactionId: 'TXN-2026-8741',
    tollGate: 'بوابة محور 26 يوليو',
    vehicleType: 'نقل خفيف / ربع ونص نقل',
    fee: 40,
    capturedAt: '2026-11-25 09:10 م',
    aiExtractedText: 'غير مقروءة',
    correctedPlate: 'لوحة غير مطابقة',
    confidence: 38,
    reason: 'طمس متعمد أو لوحة تالفة بالكامل',
    status: 'REJECTED',
    reviewedBy: 'م. كريم طارق حسن',
    reviewedAt: '2026-11-25 09:14 م',
    originalImage: buildVehiclePreviewSvg('؟ ؟ ؟ ؟؟؟؟', '#334155', 'Light Truck', 'Rejected'),
    croppedPlateImage: buildPlateCropSvg('؟ ؟ ؟ ؟؟؟؟', '#64748b'),
  },
];

export const AI_SCAN_DEMO_SCENARIOS = [
  {
    id: 'SCEN-OPEN',
    label: 'عينة ملاكي واضحة (بوابة تفتح)',
    plateNumber: 'أ ب ج ١٢٣٤',
    vehicleType: 'سيارة ملاكي',
    confidence: 97,
    gateStatus: 'OPEN',
    previewImage: buildVehiclePreviewSvg('أ ب ج ١٢٣٤', '#475569', 'Sedan', 'Clear • 97%'),
  },
  {
    id: 'SCEN-REVIEW',
    label: 'عينة إضاءة ضعيفة (مراجعة يدوية)',
    plateNumber: 'س ص ع ٥٦٧؟',
    vehicleType: 'ميكروباص / ميني باص',
    confidence: 69,
    gateStatus: 'PENDING_REVIEW',
    previewImage: buildVehiclePreviewSvg('س ص ع ٥٦٧؟', '#64748b', 'Microbus', 'Low Light • 69%'),
  },
  {
    id: 'SCEN-CLOSED',
    label: 'عينة مركبة غير مسجلة / رصيد غير كافٍ',
    plateNumber: 'ط ظ ع ٢٢٩٠',
    vehicleType: 'نقل خفيف / ربع ونص نقل',
    confidence: 92,
    gateStatus: 'CLOSED',
    previewImage: buildVehiclePreviewSvg('ط ظ ع ٢٢٩٠', '#7f1d1d', 'Light Truck', 'Blocked • 92%'),
  },
];

export const ADMIN_DAILY_REVENUE_DATA = [
  { day: 'السبت', revenue: 18400, traffic: 620 },
  { day: 'الأحد', revenue: 21200, traffic: 710 },
  { day: 'الإثنين', revenue: 19850, traffic: 665 },
  { day: 'الثلاثاء', revenue: 24300, traffic: 805 },
  { day: 'الأربعاء', revenue: 23100, traffic: 770 },
  { day: 'الخميس', revenue: 29450, traffic: 960 },
  { day: 'الجمعة', revenue: 26800, traffic: 880 },
];

export const ADMIN_TRAFFIC_BY_VEHICLE_TYPE = [
  { name: 'سيارة ملاكي', count: 3120, revenue: 62400 },
  { name: 'ميكروباص', count: 1180, revenue: 35400 },
  { name: 'نقل خفيف', count: 690, revenue: 27600 },
  { name: 'نقل ثقيل', count: 420, revenue: 31500 },
];

export const ADMIN_PAYMENT_BREAKDOWN_DATA = [
  { name: 'عمليات ناجحة', value: 4910, color: '#10b981' },
  { name: 'قيد المراجعة اليدوية', value: 315, color: '#f59e0b' },
  { name: 'عمليات مرفوضة / فاشلة', value: 185, color: '#ef4444' },
];

export const ADMIN_AI_CONFIDENCE_DISTRIBUTION = [
  { range: '90% - 100%', count: 4180, label: 'قراءة عالية الدقة' },
  { range: '80% - 89%', count: 730, label: 'قراءة مقبولة' },
  { range: '70% - 79%', count: 315, label: 'مراجعة احترازية' },
  { range: 'أقل من 70%', count: 185, label: 'تتطلب تدخل بشري' },
];

export const ADMIN_GATE_TRAFFIC_SUMMARY = [
  { gate: 'مصر - إسكندرية الصحراوي', passages: 1840, revenue: 48200 },
  { gate: 'الطريق الدائري الإقليمي', passages: 1420, revenue: 51900 },
  { gate: 'محور 26 يوليو', passages: 1150, revenue: 27400 },
  { gate: 'القاهرة - السخنة', passages: 610, revenue: 18100 },
  { gate: 'القاهرة - الإسماعيلية', passages: 390, revenue: 11500 },
];

export const ADMIN_TOTAL_USERS_COUNT = 1284;
