import { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Car,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { VEHICLE_TYPES, getFeeByVehicleType } from '../../data/mockData';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import { PlateChip } from '../../components/common/StatusBadge';

const INITIAL_FORM = {
  plateNumber: '',
  ownerName: '',
  vehicleType: VEHICLE_TYPES[0].label,
  model: '',
  color: '',
  status: 'نشطة',
};

export default function AdminVehiclesPage() {
  const {
    adminVehicles,
    addAdminVehicle,
    updateAdminVehicle,
    deleteAdminVehicle,
  } = useApp();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return adminVehicles.filter((v) => {
      const matchesSearch =
        !q ||
        v.plateNumber.toLowerCase().includes(q) ||
        v.ownerName.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q);
      const matchesType =
        typeFilter === 'ALL' || v.vehicleType === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [adminVehicles, search, typeFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm(INITIAL_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (vehicle) => {
    setEditing(vehicle);
    setForm({
      plateNumber: vehicle.plateNumber,
      ownerName: vehicle.ownerName,
      vehicleType: vehicle.vehicleType,
      model: vehicle.model,
      color: vehicle.color,
      status: vehicle.status,
    });
    setErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const next = {};
    if (!form.plateNumber.trim()) next.plateNumber = 'رقم اللوحة مطلوب.';
    if (!form.ownerName.trim()) next.ownerName = 'اسم المالك مطلوب.';
    if (!form.model.trim()) next.model = 'الموديل مطلوب.';
    if (!form.color.trim()) next.color = 'اللون مطلوب.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!validate()) return;
    if (editing) {
      updateAdminVehicle(editing.id, form);
    } else {
      addAdminVehicle(form);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            إدارة السيارات المسجلة
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            استعراض وتعديل كافة المركبات المسجلة وأسماء ملاكها وفئات التعريفة
          </p>
        </div>

        <Button variant="primary" onClick={openAdd}>
          <Plus className="w-4 h-4" />
          <span>إضافة مركبة للنظام</span>
        </Button>
      </div>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="md:col-span-2">
            <Input
              icon={Search}
              placeholder="ابحث برقم اللوحة أو اسم المالك أو الموديل..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            aria-label="تصفية حسب نوع المركبة"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:border-blue-600 focus:ring-blue-600/20"
          >
            <option value="ALL">كل أنواع المركبات</option>
            {VEHICLE_TYPES.map((vt) => (
              <option key={vt.id} value={vt.label}>
                {vt.label}
              </option>
            ))}
          </select>
        </div>
      </Card>

      <Card noPadding>
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Car}
              title="لا توجد مركبات مطابقة"
              description="جرّب تغيير نص البحث أو فلتر نوع المركبة."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">رقم اللوحة</th>
                  <th className="py-3.5 px-4 font-semibold">اسم المالك</th>
                  <th className="py-3.5 px-4 font-semibold">نوع المركبة</th>
                  <th className="py-3.5 px-4 font-semibold">التعريفة</th>
                  <th className="py-3.5 px-4 font-semibold">الموديل واللون</th>
                  <th className="py-3.5 px-4 font-semibold">الحالة</th>
                  <th className="py-3.5 px-4 font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <PlateChip plateNumber={v.plateNumber} />
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                      {v.ownerName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                      {v.vehicleType}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-blue-600 whitespace-nowrap">
                      {v.fee} ج.م
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {v.model} • {v.color}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge variant={v.status === 'نشطة' ? 'success' : 'warning'}>
                        {v.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(v)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => setDeleteTarget(v)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'تعديل بيانات المركبة' : 'إضافة مركبة جديدة'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="رقم اللوحة المصرية"
              name="plateNumber"
              placeholder="أ ب ج ١٢٣٤"
              value={form.plateNumber}
              onChange={(e) => {
                setForm((p) => ({ ...p, plateNumber: e.target.value }));
                if (errors.plateNumber)
                  setErrors((p) => ({ ...p, plateNumber: '' }));
              }}
              error={errors.plateNumber}
              required
            />
            <Input
              label="اسم المالك"
              name="ownerName"
              placeholder="الاسم الكامل للمالك"
              value={form.ownerName}
              onChange={(e) => {
                setForm((p) => ({ ...p, ownerName: e.target.value }));
                if (errors.ownerName) setErrors((p) => ({ ...p, ownerName: '' }));
              }}
              error={errors.ownerName}
              required
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-vehicle-type"
                className="block text-sm font-semibold text-slate-700"
              >
                نوع المركبة
              </label>
              <select
                id="admin-vehicle-type"
                value={form.vehicleType}
                onChange={(e) =>
                  setForm((p) => ({ ...p, vehicleType: e.target.value }))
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

            <div className="space-y-1.5">
              <label
                htmlFor="admin-vehicle-status"
                className="block text-sm font-semibold text-slate-700"
              >
                حالة المركبة
              </label>
              <select
                id="admin-vehicle-status"
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({ ...p, status: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:border-blue-600 focus:ring-blue-600/20"
              >
                <option value="نشطة">نشطة</option>
                <option value="موقوفة مؤقتاً">موقوفة مؤقتاً</option>
              </select>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-center justify-between text-xs">
            <span className="font-semibold text-blue-900">التعريفة المطبقة:</span>
            <span className="text-base font-extrabold text-blue-700">
              {getFeeByVehicleType(form.vehicleType)} ج.م
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="الموديل"
              name="model"
              placeholder="مثال: تويوتا هايس 2022"
              value={form.model}
              onChange={(e) => {
                setForm((p) => ({ ...p, model: e.target.value }));
                if (errors.model) setErrors((p) => ({ ...p, model: '' }));
              }}
              error={errors.model}
              required
            />
            <Input
              label="اللون"
              name="color"
              placeholder="مثال: فضي"
              value={form.color}
              onChange={(e) => {
                setForm((p) => ({ ...p, color: e.target.value }));
                if (errors.color) setErrors((p) => ({ ...p, color: '' }));
              }}
              error={errors.color}
              required
            />
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              {editing ? 'حفظ التعديلات' : 'إضافة المركبة'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="تأكيد حذف المركبة"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              إلغاء
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                deleteAdminVehicle(deleteTarget.id);
                setDeleteTarget(null);
              }}
            >
              تأكيد الحذف
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            هل تريد حذف المركبة ذات اللوحة{' '}
            <strong className="text-slate-900">{deleteTarget?.plateNumber}</strong>{' '}
            المملوكة لـ <strong>{deleteTarget?.ownerName}</strong>؟
          </p>
        </div>
      </Modal>
    </div>
  );
}
