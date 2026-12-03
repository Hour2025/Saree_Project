import { useCallback, useState } from 'react';
import { Car, Plus, Search } from 'lucide-react';
import { driverService } from '../services/driverService';
import { adminService } from '../services/adminService';
import { vehicleTypes, errorMessage, searchText } from '../services/presentation';
import { useResource } from '../hooks/useResource';
import RequestState, { ErrorNotice } from './common/RequestState';
import Button from './common/Button';
import Input from './common/Input';
import Card from './common/Card';
import Modal from './common/Modal';
import EmptyState from './common/EmptyState';
import { PlateChip } from './common/StatusBadge';

const blankVehicle = { plate_number: '', vehicle_type: 'sedan', model: '', color: '' };
function feeAt(gate, type) {
  const fee = gate?.fees.find((item) => item.vehicle_type === type);
  return fee ? `${fee.amount} ج.م` : 'غير محددة';
}

export default function VehicleManager({ admin = false }) {
  const service = admin ? adminService : driverService;
  const load = useCallback((signal) => Promise.all([
    service.vehicles(signal), driverService.tolls(signal), admin ? adminService.users(signal) : [],
  ]), [service, admin]);
  const resource = useResource(load);
  const [query, setQuery] = useState('');
  const [gateId, setGateId] = useState('');
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState(blankVehicle);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!resource.data) return <RequestState resource={resource} />;
  const [vehicles, tolls, users] = resource.data;
  const owners = new Map(users.map((user) => [user.id, user.full_name]));
  const drivers = users.filter((user) => user.role === 'driver');
  const gate = tolls.find((item) => String(item.id) === gateId) || tolls[0];
  const search = searchText(query);
  const filtered = vehicles.filter((row) => [row.plate_number, row.normalized_plate, row.model, row.color,
    vehicleTypes[row.vehicle_type], owners.get(row.owner_id)].some((value) => searchText(value).includes(search)));

  function open(mode, row = blankVehicle) {
    setError('');
    setDialog({ mode, row });
    const { plate_number, vehicle_type, model, color } = row;
    setForm({ plate_number, vehicle_type, model, color, ...(admin ? { owner_id: row.owner_id || '' } : {}) });
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (dialog.mode === 'delete') await service.deleteVehicle(dialog.row.id);
      else if (dialog.mode === 'edit') await service.updateVehicle(dialog.row.id, form);
      else await service.createVehicle(form);
      setDialog(null);
      resource.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });
  return <div className="space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-2xl font-extrabold">{admin ? 'إدارة السيارات' : 'سياراتي'}</h1>
      <Button onClick={() => open('create')}><Plus size={16} />إضافة سيارة</Button>
    </header>
    <Card><div className="grid md:grid-cols-2 gap-4">
      <Input label="بحث في السيارات" name="vehicle-search" icon={Search} value={query} onChange={(e) => setQuery(e.target.value)} />
      <label className="field-label">بوابة معاينة التعريفة
        <select value={gate?.id ?? ''} onChange={(e) => setGateId(e.target.value)} className="field-select">
          {!tolls.length && <option value="">لا توجد بوابات نشطة</option>}
          {tolls.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
    </div></Card>
    {!filtered.length && <EmptyState icon={Car} title="لا توجد سيارات مطابقة" />}
    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
      {filtered.map((row) => <Card key={row.id}>
        <PlateChip plateNumber={row.plate_number} />
        <h2 className="font-bold mt-4">{row.model}</h2>
        <p className="text-sm text-slate-600">{vehicleTypes[row.vehicle_type]} · {row.color}</p>
        {admin && <p className="text-sm mt-2">المالك · {owners.get(row.owner_id) || row.owner_id}</p>}
        <p className="bg-slate-50 rounded-xl p-3 my-4 text-sm">تعريفة البوابة · <strong>{feeAt(gate, row.vehicle_type)}</strong></p>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => open('edit', row)}>تعديل</Button>
          <Button size="sm" variant="ghost" onClick={() => open('delete', row)}>حذف</Button>
        </div>
      </Card>)}
    </div>
    <Modal isOpen={Boolean(dialog)} onClose={() => { if (!busy) setDialog(null); }}
      title={{ create: 'إضافة سيارة جديدة', edit: 'تعديل بيانات السيارة', delete: 'تأكيد حذف السيارة' }[dialog?.mode]}>
      {dialog && <form onSubmit={save} className="space-y-4">
        {dialog.mode === 'delete' ? <p>هل تريد حذف السيارة ذات اللوحة «{dialog.row.plate_number}»؟</p> : <>
          {admin && <label className="field-label">مالك المركبة
            <select required className="field-select" value={form.owner_id}
              onChange={(e) => setForm({ ...form, owner_id: Number(e.target.value) })}>
              <option value="">اختر سائقًا</option>
              {drivers.map((user) => <option key={user.id} value={user.id}>{user.full_name} · {user.email}</option>)}
            </select>
          </label>}
          <Input label="رقم اللوحة المصرية" name="plate_number" value={form.plate_number} maxLength={64} onChange={update('plate_number')} required />
          <label className="field-label">نوع المركبة
            <select className="field-select" value={form.vehicle_type} onChange={update('vehicle_type')}>
              {Object.entries(vehicleTypes).map(([type, label]) => <option value={type} key={type}>{label}</option>)}
            </select>
          </label>
          <p className="rounded-xl bg-blue-50 p-3 text-sm">{gate?.name || 'تعريفة العبور'} · {feeAt(gate, form.vehicle_type)}</p>
          <Input label="الموديل" name="model" value={form.model} maxLength={120} onChange={update('model')} required />
          <Input label="اللون" name="color" value={form.color} maxLength={64} onChange={update('color')} required />
        </>}
        <ErrorNotice message={error} />
        <div className="flex gap-2">
          <Button type="submit" disabled={busy} variant={dialog.mode === 'delete' ? 'danger' : 'primary'}>
            {dialog.mode === 'delete' ? 'تأكيد الحذف' : 'حفظ السيارة'}
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => setDialog(null)}>إلغاء</Button>
        </div>
      </form>}
    </Modal>
  </div>;
}
