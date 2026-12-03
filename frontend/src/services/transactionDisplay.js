import { driverService } from './driverService';

export async function loadTransactionReferences(service, signal) {
  const [vehicles, gates, readings] = await Promise.all([
    service.vehicles(signal), driverService.tolls(signal), driverService.history(signal),
  ]);
  return {
    vehicles: new Map(vehicles.map((item) => [item.id, item])),
    gates: new Map(gates.map((item) => [item.id, item.name])),
    readings: new Map(readings.map((item) => [item.id, item])),
  };
}

export function describeTransactions(rows, { vehicles, gates, readings }) {
  return rows.map((row) => {
    const record = readings.get(row.recognition_id);
    const vehicle = vehicles.get(row.vehicle_id);
    const plate = record?.normalized_ocr_text;
    return { ...row, record,
      plate: plate && plate !== vehicle?.normalized_plate ? plate : vehicle?.plate_number || plate,
      gate: gates.get(row.toll_location_id) || (row.toll_location_id && `بوابة #${row.toll_location_id}`),
    };
  });
}
