import { createContext, useContext, useMemo, useState } from 'react';
import {
  DEMO_USERS,
  INITIAL_ADMIN_VEHICLES,
  INITIAL_DRIVER_VEHICLES,
  INITIAL_MANUAL_REVIEWS,
  INITIAL_NOTIFICATIONS,
  INITIAL_TRANSACTIONS,
  INITIAL_WALLET_BALANCE,
  INITIAL_WALLET_HISTORY,
  getFeeByVehicleType,
} from '../data/mockData';

const AppContext = createContext(null);

function formatNowArabic() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const h24 = now.getHours();
  const min = String(now.getMinutes()).padStart(2, '0');
  const period = h24 >= 12 ? 'م' : 'ص';
  const h12 = String(h24 % 12 || 12).padStart(2, '0');
  return {
    display: `${y}-${m}-${d} ${h12}:${min} ${period}`,
    isoDate: `${y}-${m}-${d}`,
  };
}

export function AppProvider({ children }) {
  const [role, setRole] = useState('driver');
  const [customDriverProfile, setCustomDriverProfile] = useState(null);
  const [driverVehicles, setDriverVehicles] = useState(INITIAL_DRIVER_VEHICLES);
  const [adminVehicles, setAdminVehicles] = useState(INITIAL_ADMIN_VEHICLES);
  const [walletBalance, setWalletBalance] = useState(INITIAL_WALLET_BALANCE);
  const [walletHistory, setWalletHistory] = useState(INITIAL_WALLET_HISTORY);
  const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS);
  const [manualReviews, setManualReviews] = useState(INITIAL_MANUAL_REVIEWS);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);

  const currentUser = useMemo(() => {
    if (role === 'driver' && customDriverProfile) {
      return { ...DEMO_USERS.driver, ...customDriverProfile };
    }
    return DEMO_USERS[role] || DEMO_USERS.driver;
  }, [role, customDriverProfile]);

  const loginAs = (targetRole, userOverrides = null) => {
    setRole(targetRole);
    if (targetRole === 'driver' && userOverrides) {
      setCustomDriverProfile(userOverrides);
    }
  };

  // Driver Vehicle CRUD (keeps Admin fleet synced for demo coherence)
  const addDriverVehicle = (payload) => {
    const fee = getFeeByVehicleType(payload.vehicleType);
    const newVehicle = {
      id: `VEH-${Date.now().toString().slice(-4)}`,
      plateNumber: payload.plateNumber.trim(),
      vehicleType: payload.vehicleType,
      fee,
      color: payload.color.trim(),
      model: payload.model.trim(),
      ownerId: currentUser.id,
      ownerName: currentUser.name,
      status: 'نشطة',
      createdAt: formatNowArabic().isoDate,
    };
    setDriverVehicles((prev) => [newVehicle, ...prev]);
    setAdminVehicles((prev) => [newVehicle, ...prev]);
    return newVehicle;
  };

  const updateDriverVehicle = (id, payload) => {
    const fee = getFeeByVehicleType(payload.vehicleType);
    const updater = (list) =>
      list.map((v) =>
        v.id === id
          ? {
              ...v,
              plateNumber: payload.plateNumber.trim(),
              vehicleType: payload.vehicleType,
              fee,
              color: payload.color.trim(),
              model: payload.model.trim(),
            }
          : v
      );
    setDriverVehicles(updater);
    setAdminVehicles(updater);
  };

  const deleteDriverVehicle = (id) => {
    setDriverVehicles((prev) => prev.filter((v) => v.id !== id));
    setAdminVehicles((prev) => prev.filter((v) => v.id !== id));
  };

  // Admin Vehicle CRUD
  const addAdminVehicle = (payload) => {
    const fee = getFeeByVehicleType(payload.vehicleType);
    const newVehicle = {
      id: `VEH-${Date.now().toString().slice(-4)}`,
      plateNumber: payload.plateNumber.trim(),
      vehicleType: payload.vehicleType,
      fee,
      color: payload.color.trim(),
      model: payload.model.trim(),
      ownerId: `USR-DRV-${Math.floor(10 + Math.random() * 89)}`,
      ownerName: payload.ownerName.trim(),
      status: payload.status || 'نشطة',
      createdAt: formatNowArabic().isoDate,
    };
    setAdminVehicles((prev) => [newVehicle, ...prev]);
    return newVehicle;
  };

  const updateAdminVehicle = (id, payload) => {
    const fee = getFeeByVehicleType(payload.vehicleType);
    const updater = (list) =>
      list.map((v) =>
        v.id === id
          ? {
              ...v,
              plateNumber: payload.plateNumber.trim(),
              vehicleType: payload.vehicleType,
              fee,
              color: payload.color.trim(),
              model: payload.model.trim(),
              ownerName: payload.ownerName ? payload.ownerName.trim() : v.ownerName,
              status: payload.status || v.status,
            }
          : v
      );
    setAdminVehicles(updater);
    setDriverVehicles(updater);
  };

  const deleteAdminVehicle = (id) => {
    setAdminVehicles((prev) => prev.filter((v) => v.id !== id));
    setDriverVehicles((prev) => prev.filter((v) => v.id !== id));
  };

  // Wallet Top-Up
  const topUpWallet = (amount, methodLabel = 'بطاقة بنكية') => {
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return null;
    const { display } = formatNowArabic();
    const entry = {
      id: `WLT-${Date.now().toString().slice(-4)}`,
      type: 'TOPUP',
      title: `شحن المحفظة (${methodLabel})`,
      amount: numericAmount,
      date: display,
      status: 'SUCCESS',
      reference: `PAY-${Math.floor(100000 + Math.random() * 900000)}`,
    };
    setWalletBalance((prev) => prev + numericAmount);
    setWalletHistory((prev) => [entry, ...prev]);
    setNotifications((prev) => [
      {
        id: `NTF-${Date.now()}`,
        role: 'driver',
        title: 'تم شحن المحفظة بنجاح',
        message: `تم إضافة ${numericAmount} ج.م إلى رصيد محفظتك عبر ${methodLabel}.`,
        time: 'الآن',
        read: false,
        type: 'success',
      },
      ...prev,
    ]);
    return entry;
  };

  // AI Scan Simulation
  const runAiScanSimulation = ({
    previewImage,
    plateNumber,
    vehicleType,
    confidence,
    tollGate,
    gateStatus,
  }) => {
    const fee = getFeeByVehicleType(vehicleType);
    const { display, isoDate } = formatNowArabic();
    const txnId = `TXN-2026-${Math.floor(8900 + Math.random() * 999)}`;

    let actualGateStatus = gateStatus;
    let txnStatus = 'SUCCESS';
    let notes = 'تم التعرف على اللوحة وخصم الرسوم وفتح البوابة تلقائياً.';

    if (gateStatus === 'OPEN') {
      if (walletBalance < fee) {
        actualGateStatus = 'CLOSED';
        txnStatus = 'FAILED';
        notes = 'رصيد المحفظة غير كافٍ لإتمام خصم الرسوم.';
      } else {
        setWalletBalance((prev) => prev - fee);
        setWalletHistory((prev) => [
          {
            id: `WLT-${Date.now().toString().slice(-4)}`,
            type: 'TOLL_PAYMENT',
            title: `رسوم عبور - ${tollGate}`,
            plateNumber,
            amount: -fee,
            date: display,
            status: 'SUCCESS',
            reference: txnId,
          },
          ...prev,
        ]);
      }
    } else if (gateStatus === 'PENDING_REVIEW') {
      txnStatus = 'PENDING_REVIEW';
      notes = 'نسبة الثقة منخفضة، تم تحويل القراءة للمراجعة اليدوية.';
      setManualReviews((prev) => [
        {
          id: `REV-${Date.now().toString().slice(-4)}`,
          transactionId: txnId,
          tollGate,
          vehicleType,
          fee,
          capturedAt: display,
          aiExtractedText: plateNumber,
          suggestedPlate: plateNumber.replace('؟', '٨'),
          confidence,
          reason: 'قراءة AI غير مؤكدة من شاشة المحاكاة التجريبية',
          status: 'PENDING',
          originalImage: previewImage,
          croppedPlateImage: previewImage,
        },
        ...prev,
      ]);
    } else {
      txnStatus = 'FAILED';
      notes = 'تعذر فتح البوابة — المركبة غير مفعلة أو الرصيد غير كافٍ.';
    }

    const newTxn = {
      id: txnId,
      ownerId: DEMO_USERS.driver.id,
      ownerName: DEMO_USERS.driver.name,
      plateNumber,
      tollGate,
      vehicleType,
      fee,
      date: display,
      isoDate,
      status: txnStatus,
      gateStatus: actualGateStatus,
      confidence,
      paymentMethod:
        txnStatus === 'PENDING_REVIEW' ? 'معلق لحين المراجعة' : 'المحفظة الرقمية',
      notes,
    };

    setTransactions((prev) => [newTxn, ...prev]);
    setNotifications((prev) => [
      {
        id: `NTF-${Date.now()}`,
        role: 'driver',
        title:
          actualGateStatus === 'OPEN'
            ? 'تم فتح البوابة وخصم الرسوم'
            : actualGateStatus === 'PENDING_REVIEW'
              ? 'عملية محولة للمراجعة اليدوية'
              : 'لم يتم فتح البوابة',
        message: `اللوحة (${plateNumber}) عند ${tollGate} — الحالة: ${actualGateStatus}.`,
        time: 'الآن',
        read: false,
        type:
          actualGateStatus === 'OPEN'
            ? 'success'
            : actualGateStatus === 'PENDING_REVIEW'
              ? 'warning'
              : 'danger',
      },
      ...prev,
    ]);

    return {
      ...newTxn,
      fee,
    };
  };

  // Admin Manual Verification Actions
  const approveManualReview = (reviewId, correctedPlate) => {
    const { display } = formatNowArabic();
    let targetTxnId = null;
    setManualReviews((prev) =>
      prev.map((rev) => {
        if (rev.id === reviewId) {
          targetTxnId = rev.transactionId;
          return {
            ...rev,
            correctedPlate: correctedPlate.trim(),
            status: 'APPROVED',
            reviewedBy: DEMO_USERS.admin.name,
            reviewedAt: display,
          };
        }
        return rev;
      })
    );

    if (targetTxnId) {
      setTransactions((prev) =>
        prev.map((t) =>
          t.id === targetTxnId
            ? {
                ...t,
                plateNumber: correctedPlate.trim(),
                status: 'SUCCESS',
                gateStatus: 'OPEN',
                paymentMethod: 'المحفظة الرقمية (بعد المراجعة)',
                notes: `تم اعتماد اللوحة يدوياً (${correctedPlate.trim()}) وتحصيل الرسوم.`,
              }
            : t
        )
      );
    }
  };

  const rejectManualReview = (reviewId, reason = 'لوحة غير مطابقة أو مطموسة') => {
    const { display } = formatNowArabic();
    let targetTxnId = null;
    setManualReviews((prev) =>
      prev.map((rev) => {
        if (rev.id === reviewId) {
          targetTxnId = rev.transactionId;
          return {
            ...rev,
            correctedPlate: rev.aiExtractedText,
            status: 'REJECTED',
            reason,
            reviewedBy: DEMO_USERS.admin.name,
            reviewedAt: display,
          };
        }
        return rev;
      })
    );

    if (targetTxnId) {
      setTransactions((prev) =>
        prev.map((t) =>
          t.id === targetTxnId
            ? {
                ...t,
                status: 'FAILED',
                gateStatus: 'CLOSED',
                paymentMethod: 'مرفوضة بعد المراجعة',
                notes: reason,
              }
            : t
        )
      );
    }
  };

  const markNotificationRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsRead = (targetRole) => {
    setNotifications((prev) =>
      prev.map((n) => (n.role === targetRole ? { ...n, read: true } : n))
    );
  };

  const value = {
    role,
    setRole,
    currentUser,
    loginAs,
    driverVehicles,
    addDriverVehicle,
    updateDriverVehicle,
    deleteDriverVehicle,
    adminVehicles,
    addAdminVehicle,
    updateAdminVehicle,
    deleteAdminVehicle,
    walletBalance,
    walletHistory,
    topUpWallet,
    transactions,
    runAiScanSimulation,
    manualReviews,
    approveManualReview,
    rejectManualReview,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
