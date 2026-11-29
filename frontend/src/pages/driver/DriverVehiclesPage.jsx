import { useMemo, useState } from 'react';
import {
  Car,
  Plus,
  Pencil,
  Trash2,
  Search,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { VEHICLE_TYPES, getFeeByVehicleType } from '../../data/mockData';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import { PlateChip } from '../../components/common/StatusBadge';

const INITIAL_FORM = {
  plateNumber: '',
  vehicleType: VEHICLE_TYPES[0].label,
  color: '',
  model: '',
};

export default function DriverVehiclesPage() {
  const {
    driverVehicles,
    addDriverVehicle,
    updateDriverVehicle,
    deleteDriverVehicle,
  } = useApp();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return driverVehicles;
    return driverVehicles.filter(
      (v) =>
        v.plateNumber.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.vehicleType.toLowerCase().includes(q)
    );
  }, [driverVehicles, search]);

  const openAddModal = () => {
    setEditingVehicle(null);
    setForm(INITIAL_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (vehicle) => {
    setEditingVehicle(vehicle);
    setForm({
      plateNumber: vehicle.plateNumber,
      vehicleType: vehicle.vehicleType,
      color: vehicle.color,
      model: vehicle.model,
    });
    setErrors({});
    setModalOpen(true);
  };

  const validateForm = () => {
    const nextErrors = {};
    if (!form.plateNumber.trim()) {
      nextErrors.plateNumber = 'رقم اللوحة المصرية مطلوب.';
    } else if (form.plateNumber.trim().length < 4) {
      nextErrors.plateNumber = 'أدخل رقم اللوحة كاملاً (مثال: أ ب ج ١٢٣٤).';
    }
    if (!form.model.trim()) {
      nextErrors.model = 'موديل السيارة مطلوب.';
    }
    if (!form.color.trim()) {
      nextErrors.color = 'لون السيارة مطلوب.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    if (editingVehicle) {
      updateDriverVehicle(editingVehicle.id, form);
    } else {
      addDriverVehicle(form);
    }
    setModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteDriverVehicle(deleteTarget.id);
    setDeleteTarget(null);
  };

  const calculatedFee = getFeeByVehicleType(form.vehicleType);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">سياراتي المسجلة</h1>
          <p className="text-sm text-slate-500 mt-1">
            أضف وأدر مركباتك باللوحات المصرية لتفعيل الخصم التلقائي عند البوابات
          </p>
        </div>

        <Button variant="primary" onClick={openAddModal}>
          <Plus className="w-4 h-4" />
          <span>إضافة سيارة جديدة</span>
        </Button>
      </div>

      {/* Search Bar */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="w-full sm:max-w-md">
            <Input
              icon={Search}
              placeholder="ابحث برقم اللوحة أو الموديل أو نوع المركبة..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="text-xs font-semibold text-slate-500">
            إجمالي المركبات الظاهرة: {filteredVehicles.length} من {driverVehicles.length}
          </div>
        </div>
      </Card>

      {/* Vehicles Grid */}
      {filteredVehicles.length === 0 ? (
        <EmptyState
          icon={Car}
          title="لا توجد سيارات مطابقة"
          description="لم نجد مركبات مطابقة للبحث، أو لم تقم بإضافة سيارة بعد."
          action={
            <Button variant="primary" onClick={openAddModal}>
              <Plus className="w-4 h-4" />
              <span>إضافة سيارة الآن</span>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredVehicles.map((vehicle) => (
            <Card key={vehicle.id} className="flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <PlateChip plateNumber={vehicle.plateNumber} />
                  <Badge variant={vehicle.status === 'نشطة' ? 'success' : 'warning'}>
                    {vehicle.status}
                  </Badge>
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {vehicle.model}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {vehicle.vehicleType} • اللون: {vehicle.color}
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">
                    تعريفة البوابة المقررة
                  </span>
                  <span className="text-base font-extrabold text-blue-600">
                    {vehicle.fee} ج.م
                  </span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => openEditModal(vehicle)}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>تعديل</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  onClick={() => setDeleteTarget(vehicle)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف</span>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Vehicle Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingVehicle ? 'تعديل بيانات السيارة' : 'إضافة سيارة جديدة'}
        subtitle="سيتم احتساب رسوم الكارتة تلقائياً حسب نوع المركبة المختار"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="رقم اللوحة المصرية"
            name="plateNumber"
            placeholder="مثال: أ ب ج ١٢٣٤"
            value={form.plateNumber}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, plateNumber: e.target.value }));
              if (errors.plateNumber)
                setErrors((prev) => ({ ...prev, plateNumber: '' }));
            }}
            error={errors.plateNumber}
            helperText="أدخل الحروف والأرقام كما تظهر على اللوحة المعدنية"
            required
          />

          <div className="space-y-1.5">
            <label
              htmlFor="driver-vehicle-type"
              className="block text-sm font-semibold text-slate-700"
            >
              نوع المركبة <span className="text-red-500">*</span>
            </label>
            <select
              id="driver-vehicle-type"
              value={form.vehicleType}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, vehicleType: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:border-blue-600 focus:ring-blue-600/20"
            >
              {VEHICLE_TYPES.map((vt) => (
                <option key={vt.id} value={vt.label}>
                  {vt.label} ({vt.fee} ج.م)
                </option>
              ))}
            </select>
          </div>

          {/* Auto Fee Display */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-blue-900">
              رسوم البوابة التلقائية لهذا النوع
            </span>
            <span className="text-lg font-extrabold text-blue-700">
              {calculatedFee} ج.م
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="الموديل وسنة الصنع"
              name="model"
              placeholder="مثال: هيونداي إلنترا 2023"
              value={form.model}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, model: e.target.value }));
                if (errors.model) setErrors((prev) => ({ ...prev, model: '' }));
              }}
              error={errors.model}
              required
            />

            <Input
              label="لون السيارة"
              name="color"
              placeholder="مثال: أبيض لؤلؤي"
              value={form.color}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, color: e.target.value }));
                if (errors.color) setErrors((prev) => ({ ...prev, color: '' }));
              }}
              error={errors.color}
              required
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              {editingVehicle ? 'حفظ التعديلات' : 'إضافة السيارة'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="تأكيد حذف السيارة"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              إلغاء
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete}>
              نعم، حذف السيارة
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-900">
              هل أنت متأكد من حذف السيارة ({deleteTarget?.plateNumber})؟
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              لن يتم التعرف على هذه اللوحة تلقائياً للخصم من محفظتك بعد الحذف، ويمكنك إضافتها مرة أخرى لاحقاً.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
