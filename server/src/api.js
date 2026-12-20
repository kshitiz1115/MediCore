import { Router } from 'express';
import { pool, inTransaction } from './db.js';

export const api = Router();
const route = handler => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

const resources = {
  departments: { table: 'departments', search: ['name', 'description'], fields: ['name', 'description', 'color'], required: ['name'] },
  patients: { table: 'patients', search: ['first_name', 'last_name', 'email', 'phone'], fields: ['first_name', 'last_name', 'date_of_birth', 'gender', 'blood_type', 'phone', 'email', 'address', 'emergency_contact', 'allergies'], required: ['first_name', 'last_name', 'date_of_birth', 'gender', 'phone'] },
  doctors: { table: 'doctors', search: ['first_name', 'last_name', 'specialization', 'email'], fields: ['first_name', 'last_name', 'specialization', 'department_id', 'phone', 'email', 'license_number', 'availability', 'consultation_fee'], required: ['first_name', 'last_name', 'specialization', 'department_id', 'email', 'license_number'] },
  appointments: { table: 'appointments', search: ['a.reason', 'a.status', 'p.first_name', 'p.last_name', 'd.first_name', 'd.last_name'], fields: ['patient_id', 'doctor_id', 'start_at', 'end_at', 'reason', 'status', 'notes'], required: ['patient_id', 'doctor_id', 'start_at', 'end_at', 'reason'] },
  'medical-records': { table: 'medical_records', search: ['m.diagnosis', 'm.observations', 'm.treatment', 'p.first_name', 'p.last_name'], fields: ['patient_id', 'doctor_id', 'appointment_id', 'recorded_at', 'diagnosis', 'observations', 'treatment', 'follow_up_date'], required: ['patient_id', 'doctor_id', 'recorded_at', 'diagnosis'] },
  medicines: { table: 'medicines', search: ['name', 'category'], fields: ['name', 'category', 'strength', 'unit_price', 'stock_quantity'], required: ['name', 'category', 'strength', 'unit_price'] },
  prescriptions: { table: 'prescriptions', search: ['pr.instructions', 'p.first_name', 'p.last_name'], fields: ['patient_id', 'doctor_id', 'medical_record_id', 'issued_at', 'instructions'], required: ['patient_id', 'doctor_id', 'issued_at'] },
  wards: { table: 'wards', search: ['name', 'ward_type'], fields: ['name', 'ward_type', 'floor', 'description'], required: ['name', 'ward_type'] },
  beds: { table: 'beds', search: ['b.bed_number', 'b.status', 'w.name'], fields: ['ward_id', 'bed_number', 'status'], required: ['ward_id', 'bed_number'] },
  admissions: { table: 'admissions', search: ['ad.diagnosis', 'ad.status', 'p.first_name', 'p.last_name'], fields: ['patient_id', 'bed_id', 'doctor_id', 'admitted_at', 'discharged_at', 'diagnosis', 'status'], required: ['patient_id', 'bed_id', 'doctor_id', 'admitted_at', 'diagnosis'] },
  bills: { table: 'bills', search: ['bi.description', 'bi.status', 'p.first_name', 'p.last_name'], fields: ['patient_id', 'appointment_id', 'issued_at', 'due_date', 'description', 'total_amount'], required: ['patient_id', 'issued_at', 'total_amount'] },
  payments: { table: 'payments', search: ['pay.method', 'pay.reference', 'p.first_name', 'p.last_name'], fields: ['bill_id', 'amount', 'method', 'reference', 'paid_at'], required: ['bill_id', 'amount', 'method'] }
};

const enumValues = {
  gender: ['female', 'male', 'non_binary', 'prefer_not_to_say'],
  blood_type: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'],
  availability: ['available', 'on_leave', 'unavailable'],
  ward_type: ['general', 'icu', 'maternity', 'pediatric', 'recovery', 'private'],
  method: ['card', 'cash', 'bank_transfer', 'insurance', 'mobile_money']
};
const statusValues = {
  appointments: ['scheduled', 'checked_in', 'completed', 'cancelled', 'no_show'],
  beds: ['available', 'occupied', 'maintenance'],
  admissions: ['admitted', 'discharged'],
  bills: ['unpaid', 'partial', 'paid', 'overdue']
};
const numericFields = new Set(['department_id', 'patient_id', 'doctor_id', 'appointment_id', 'medical_record_id', 'medicine_id', 'ward_id', 'bed_id', 'bill_id', 'consultation_fee', 'unit_price', 'stock_quantity', 'quantity', 'amount', 'total_amount']);

function validateInput(name, body, creating) {
  const config = resources[name];
  if (creating) {
    const missing = config.required.filter(field => body[field] === undefined || body[field] === null || body[field] === '');
    if (missing.length) throw Object.assign(new Error(`Required fields: ${missing.join(', ')}`), { status: 400 });
  }
  for (const field of config.fields) {
    const value = body[field];
    if (value === undefined || value === null || value === '') continue;
    if (numericFields.has(field)) {
      const number = Number(value);
      const integerRequired = field.endsWith('_id') || field === 'stock_quantity' || field === 'quantity';
      if (!Number.isFinite(number) || (integerRequired && !Number.isInteger(number)) || (field.endsWith('_id') ? number < 1 : number < 0)) {
        throw Object.assign(new Error(`${field} must be a valid ${field.endsWith('_id') ? 'positive identifier' : 'number'}`), { status: 400 });
      }
    }
    if (field === 'status' && statusValues[name] && !statusValues[name].includes(String(value))) {
      throw Object.assign(new Error(`status must be one of: ${statusValues[name].join(', ')}`), { status: 400 });
    }
    if (enumValues[field] && !enumValues[field].includes(String(value))) {
      throw Object.assign(new Error(`${field} must be one of: ${enumValues[field].join(', ')}`), { status: 400 });
    }
    if (['date_of_birth', 'start_at', 'end_at', 'recorded_at', 'follow_up_date', 'issued_at', 'admitted_at', 'discharged_at', 'due_date', 'paid_at'].includes(field)
      && Number.isNaN(new Date(value).getTime())) {
      throw Object.assign(new Error(`${field} must be a valid date`), { status: 400 });
    }
    if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))) {
      throw Object.assign(new Error('email must be a valid email address'), { status: 400 });
    }
    if (typeof value === 'string' && value.length > 5000) {
      throw Object.assign(new Error(`${field} exceeds the maximum supported length`), { status: 400 });
    }
  }
}

function validatePrescriptionItem(item) {
  if (!Number.isInteger(Number(item.medicine_id)) || Number(item.medicine_id) < 1
    || !item.dosage || !item.duration || !Number.isInteger(Number(item.quantity)) || Number(item.quantity) < 1) {
    throw Object.assign(new Error('Each medicine requires a valid medicine, dosage, duration, and positive quantity'), { status: 400 });
  }
}

function validatePatientMedicalDetails(value) {
  if (value === undefined || value === null) return null;
  const allowedFields = ['previous_history', 'diagnosis', 'doctor_id', 'treatment'];
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw Object.assign(new Error('medical_details must be an object'), { status: 400 });
  }
  const unsupportedField = Object.keys(value).find(field => !allowedFields.includes(field));
  if (unsupportedField) {
    throw Object.assign(new Error(`Unsupported medical detail field: ${unsupportedField}`), { status: 400 });
  }
  for (const field of ['previous_history', 'diagnosis', 'treatment']) {
    if (value[field] !== undefined && value[field] !== null && typeof value[field] !== 'string') {
      throw Object.assign(new Error(`${field} must be text`), { status: 400 });
    }
    if (typeof value[field] === 'string' && value[field].length > 5000) {
      throw Object.assign(new Error(`${field} exceeds the maximum supported length`), { status: 400 });
    }
  }

  const details = {
    previous_history: String(value.previous_history || '').trim(),
    diagnosis: String(value.diagnosis || '').trim(),
    doctor_id: value.doctor_id === undefined || value.doctor_id === null || value.doctor_id === '' ? null : Number(value.doctor_id),
    treatment: String(value.treatment || '').trim()
  };
  if (details.diagnosis.length > 255) {
    throw Object.assign(new Error('diagnosis must not exceed 255 characters'), { status: 400 });
  }
  if (details.doctor_id !== null && (!Number.isInteger(details.doctor_id) || details.doctor_id < 1)) {
    throw Object.assign(new Error('doctor_id must be a valid positive identifier'), { status: 400 });
  }
  const hasDetails = Boolean(details.previous_history || details.diagnosis || details.doctor_id || details.treatment);
  if (!hasDetails) return null;
  if (!details.doctor_id) {
    throw Object.assign(new Error('Select a doctor to record medical details'), { status: 400 });
  }
  if (!details.diagnosis) {
    throw Object.assign(new Error('Enter a diagnosis or reason for consultation to record medical details'), { status: 400 });
  }
  return details;
}

const projections = {
  patients: 'p.*, TIMESTAMPDIFF(YEAR, p.date_of_birth, CURDATE()) AS age',
  doctors: 'd.*, dep.name AS department_name',
  appointments: 'a.*, CONCAT(p.first_name, " ", p.last_name) AS patient_name, CONCAT(d.first_name, " ", d.last_name) AS doctor_name, d.specialization',
  'medical-records': 'm.*, CONCAT(p.first_name, " ", p.last_name) AS patient_name, CONCAT(d.first_name, " ", d.last_name) AS doctor_name',
  prescriptions: 'pr.*, CONCAT(p.first_name, " ", p.last_name) AS patient_name, CONCAT(d.first_name, " ", d.last_name) AS doctor_name',
  beds: 'b.*, w.name AS ward_name, w.ward_type',
  admissions: 'ad.*, CONCAT(p.first_name, " ", p.last_name) AS patient_name, CONCAT(d.first_name, " ", d.last_name) AS doctor_name, b.bed_number, w.name AS ward_name',
  bills: 'bi.*, CONCAT(p.first_name, " ", p.last_name) AS patient_name, COALESCE(SUM(pay.amount), 0) AS paid_amount, bi.total_amount - COALESCE(SUM(pay.amount), 0) AS balance',
  payments: 'pay.*, CONCAT(p.first_name, " ", p.last_name) AS patient_name, bi.id AS bill_number'
};

const sources = {
  patients: ['patients p', 'p.id', ''],
  doctors: ['doctors d LEFT JOIN departments dep ON dep.id = d.department_id', 'd.id', ''],
  appointments: ['appointments a JOIN patients p ON p.id = a.patient_id JOIN doctors d ON d.id = a.doctor_id', 'a.id', ''],
  'medical-records': ['medical_records m JOIN patients p ON p.id = m.patient_id JOIN doctors d ON d.id = m.doctor_id', 'm.id', ''],
  prescriptions: ['prescriptions pr JOIN patients p ON p.id = pr.patient_id JOIN doctors d ON d.id = pr.doctor_id', 'pr.id', ''],
  beds: ['beds b JOIN wards w ON w.id = b.ward_id', 'b.id', ''],
  admissions: ['admissions ad JOIN patients p ON p.id = ad.patient_id JOIN doctors d ON d.id = ad.doctor_id JOIN beds b ON b.id = ad.bed_id JOIN wards w ON w.id = b.ward_id', 'ad.id', ''],
  bills: ['bills bi JOIN patients p ON p.id = bi.patient_id LEFT JOIN payments pay ON pay.bill_id = bi.id', 'bi.id', ' GROUP BY bi.id'],
  payments: ['payments pay JOIN bills bi ON bi.id = pay.bill_id JOIN patients p ON p.id = bi.patient_id', 'pay.id', '']
};

api.get('/health', route(async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ success: true, data: { status: 'ok', database: 'connected' } });
}));

api.get('/dashboard', route(async (_req, res) => {
  const [[counts]] = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM patients) AS patients,
      (SELECT COUNT(*) FROM doctors) AS doctors,
      (SELECT COUNT(*) FROM appointments WHERE DATE(start_at) = CURDATE() AND status IN ('scheduled','checked_in')) AS appointments_today,
      (SELECT COUNT(*) FROM beds WHERE status = 'occupied') AS beds_occupied,
      (SELECT COUNT(*) FROM beds) AS beds_total,
      (SELECT COALESCE(SUM(total_amount),0) FROM bills WHERE DATE(issued_at) >= DATE_FORMAT(CURDATE(), '%Y-%m-01') AND issued_at < DATE_ADD(CURDATE(), INTERVAL 1 DAY)) AS monthly_revenue,
      (SELECT COALESCE(SUM(amount),0) FROM payments WHERE DATE(paid_at) >= DATE_FORMAT(CURDATE(), '%Y-%m-01') AND paid_at < DATE_ADD(CURDATE(), INTERVAL 1 DAY)) AS collected_this_month
  `);
  const [monthlyRows] = await pool.query(`
    SELECT DATE_FORMAT(issued_at, '%Y-%m') AS period, SUM(total_amount) AS billed, 0 AS collected
    FROM bills     WHERE issued_at >= DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 5 MONTH), '%Y-%m-01') AND issued_at < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
    GROUP BY YEAR(issued_at), MONTH(issued_at), DATE_FORMAT(issued_at, '%Y-%m')
    UNION ALL
    SELECT DATE_FORMAT(paid_at, '%Y-%m') AS period, 0 AS billed, SUM(amount) AS collected
    FROM payments WHERE paid_at >= DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 5 MONTH), '%Y-%m-01') AND paid_at < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
    GROUP BY YEAR(paid_at), MONTH(paid_at), DATE_FORMAT(paid_at, '%Y-%m')
  `);
  const monthly = new Map();
  for (const row of monthlyRows) {
    const month = monthly.get(row.period) || { period: row.period, billed: 0, collected: 0 };
    month.billed += Number(row.billed);
    month.collected += Number(row.collected);
    monthly.set(row.period, month);
  }
  const revenue = [...monthly.values()].sort((a, b) => a.period.localeCompare(b.period)).map(row => ({
    month: new Date(`${row.period}-01T12:00:00`).toLocaleDateString('en-US', { month: 'short' }),
    billed: row.billed,
    collected: row.collected
  }));
  const [appointments] = await pool.query(`
    SELECT a.id, a.start_at, a.end_at, a.reason, a.status, CONCAT(p.first_name,' ',p.last_name) AS patient_name,
      CONCAT(d.first_name,' ',d.last_name) AS doctor_name, d.specialization
    FROM appointments a JOIN patients p ON p.id=a.patient_id JOIN doctors d ON d.id=a.doctor_id
    WHERE a.start_at >= NOW() AND a.start_at < DATE_ADD(CURDATE(), INTERVAL 2 DAY) AND a.status IN ('scheduled','checked_in')
    ORDER BY a.start_at LIMIT 8
  `);
  const [activity] = await pool.query(`
    SELECT id, first_name, last_name, gender, blood_type, created_at FROM patients ORDER BY created_at DESC LIMIT 5
  `);
  const [occupancy] = await pool.query(`
    SELECT w.name AS ward, COUNT(b.id) AS total, SUM(b.status='occupied') AS occupied
    FROM wards w LEFT JOIN beds b ON b.ward_id=w.id GROUP BY w.id ORDER BY w.name
  `);
  res.json({ success: true, data: { ...counts, revenue, appointments, activity, occupancy } });
}));

api.get('/prescriptions/:id/items', route(async (req, res) => {
  const [rows] = await pool.execute(`
    SELECT pi.*, me.name AS medicine_name, me.strength
    FROM prescription_items pi JOIN medicines me ON me.id=pi.medicine_id
    WHERE pi.prescription_id=? ORDER BY pi.id`, [req.params.id]);
  res.json({ success: true, data: rows });
}));

api.get('/resource/:name', route(async (req, res) => {
  const name = req.params.name;
  const config = resources[name];
  if (!config) throw Object.assign(new Error('Unknown resource'), { status: 404 });
  let sql;
  const params = [];
  if (sources[name]) {
    const [from, , group] = sources[name];
    const where = config.search.map(field => `${field} LIKE ?`).join(' OR ');
    const search = req.query.search ? ` WHERE (${where})` : '';
    if (req.query.search) config.search.forEach(() => params.push(`%${req.query.search}%`));
    sql = `SELECT ${projections[name]} FROM ${from}${search}${group} ORDER BY ${sources[name][1]} DESC`;
  } else {
    const where = config.search.map(field => `${field} LIKE ?`).join(' OR ');
    const search = req.query.search ? ` WHERE (${where})` : '';
    if (req.query.search) config.search.forEach(() => params.push(`%${req.query.search}%`));
    sql = `SELECT * FROM ${config.table}${search} ORDER BY id DESC`;
  }
  const [rows] = await pool.execute(sql, params);
  res.json({ success: true, data: rows });
}));

api.post('/resource/:name', route(async (req, res) => {
  const { name } = req.params;
  const config = resources[name];
  if (!config) throw Object.assign(new Error('Unknown resource'), { status: 404 });
  const body = req.body || {};
  validateInput(name, body, true);
  const allowed = config.fields.filter(field => body[field] !== undefined);
  const values = allowed.map(field => body[field]);
  const medicalDetails = name === 'patients' ? validatePatientMedicalDetails(body.medical_details) : null;
  let result;
  if (name === 'patients') {
    result = await inTransaction(async connection => {
      const [created] = await connection.execute(
        `INSERT INTO patients (${allowed.join(',')}) VALUES (${allowed.map(() => '?').join(',')})`, values);
      if (medicalDetails) {
        const [doctors] = await connection.execute('SELECT id FROM doctors WHERE id=? FOR UPDATE', [medicalDetails.doctor_id]);
        if (!doctors.length) throw Object.assign(new Error('Selected doctor was not found'), { status: 404 });
        await connection.execute(
          'INSERT INTO medical_records (patient_id, doctor_id, diagnosis, observations, treatment) VALUES (?,?,?,?,?)',
          [created.insertId, medicalDetails.doctor_id, medicalDetails.diagnosis, medicalDetails.previous_history || null, medicalDetails.treatment || null]);
      }
      return created;
    });
  } else if (name === 'appointments') {
    const [start, end] = [new Date(body.start_at), new Date(body.end_at)];
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      throw Object.assign(new Error('Appointment end time must be after its start time'), { status: 400 });
    }
    result = await inTransaction(async connection => {
      const [doctors] = await connection.execute('SELECT availability FROM doctors WHERE id=? FOR UPDATE', [body.doctor_id]);
      if (!doctors.length) throw Object.assign(new Error('Doctor not found'), { status: 404 });
      if (doctors[0].availability !== 'available') throw Object.assign(new Error('This clinician is not currently available for appointments'), { status: 409 });
      await connection.execute('SELECT id FROM patients WHERE id=? FOR UPDATE', [body.patient_id]);
      const [conflicts] = await connection.execute(`
        SELECT id FROM appointments
        WHERE status != 'cancelled' AND (doctor_id=? OR patient_id=?)
          AND start_at < ? AND end_at > ? LIMIT 1`,
      [body.doctor_id, body.patient_id, body.end_at, body.start_at]);
      if (conflicts.length) throw Object.assign(new Error('This patient or doctor already has an appointment at that time'), { status: 409 });
      const [created] = await connection.execute(
        `INSERT INTO appointments (${allowed.join(',')}) VALUES (${allowed.map(() => '?').join(',')})`, values);
      return created;
    });
  }
  if (name === 'beds' && body.status === 'occupied') throw Object.assign(new Error('Bed occupancy is managed by admissions'), { status: 409 });
  if (name === 'prescriptions') {
    if (!Array.isArray(body.items) || body.items.length === 0) throw Object.assign(new Error('Add at least one medicine'), { status: 400 });
    result = await inTransaction(async connection => {
      const [created] = await connection.execute(
        `INSERT INTO prescriptions (${allowed.join(',')}) VALUES (${allowed.map(() => '?').join(',')})`, values);
      for (const item of body.items) {
        validatePrescriptionItem(item);
        await connection.execute(
          'INSERT INTO prescription_items (prescription_id, medicine_id, dosage, frequency, duration, quantity) VALUES (?,?,?,?,?,?)',
          [created.insertId, item.medicine_id, item.dosage, item.frequency || 'As directed', item.duration, item.quantity]);
      }
      return created;
    });
  } else if (name === 'payments') {
    result = await inTransaction(async connection => {
      const [billRows] = await connection.execute('SELECT total_amount FROM bills WHERE id=? FOR UPDATE', [body.bill_id]);
      if (!billRows.length) throw Object.assign(new Error('Bill not found'), { status: 404 });
      const [[paid]] = await connection.execute('SELECT COALESCE(SUM(amount),0) AS amount FROM payments WHERE bill_id=?', [body.bill_id]);
      if (Number(body.amount) <= 0 || Number(body.amount) > Number(billRows[0].total_amount) - Number(paid.amount) + 0.001) {
        throw Object.assign(new Error('Payment must be greater than zero and no more than the outstanding balance'), { status: 400 });
      }
      const fields = ['bill_id', 'amount', 'method', 'reference'];
      const vals = fields.map(field => body[field] ?? null);
      const [created] = await connection.execute(`INSERT INTO payments (${fields.join(',')}) VALUES (?,?,?,?)`, vals);
      return created;
    });
  } else if (name === 'admissions') {
    if (new Date(body.admitted_at) > new Date()) {
      throw Object.assign(new Error('Admission date cannot be in the future'), { status: 400 });
    }
    if (body.status && body.status !== 'admitted') throw Object.assign(new Error('New admissions must begin in admitted status'), { status: 400 });
    result = await inTransaction(async connection => {
      const [beds] = await connection.execute('SELECT status FROM beds WHERE id=? FOR UPDATE', [body.bed_id]);
      if (!beds.length) throw Object.assign(new Error('Bed not found'), { status: 404 });
      if (beds[0].status !== 'available') throw Object.assign(new Error('Selected bed is not available'), { status: 409 });
      await connection.execute('SELECT id FROM patients WHERE id=? FOR UPDATE', [body.patient_id]);
      const [activeAdmissions] = await connection.execute('SELECT id FROM admissions WHERE patient_id=? AND status="admitted" LIMIT 1 FOR UPDATE', [body.patient_id]);
      if (activeAdmissions.length) throw Object.assign(new Error('This patient already has an active admission'), { status: 409 });
      const fields = config.fields.filter(field => body[field] !== undefined);
      const [created] = await connection.execute(
        `INSERT INTO admissions (${fields.join(',')}) VALUES (${fields.map(() => '?').join(',')})`, fields.map(field => body[field]));
      return created;
    });
  } else if (!['appointments', 'patients'].includes(name)) {
    const [created] = await pool.execute(
      `INSERT INTO ${config.table} (${allowed.join(',')}) VALUES (${allowed.map(() => '?').join(',')})`, values);
    result = created;
  }
  res.status(201).json({ success: true, data: { id: result.insertId }, message: 'Created successfully' });
}));

api.put('/resource/:name/:id', route(async (req, res) => {
  const { name, id } = req.params;
  const config = resources[name];
  if (!config) throw Object.assign(new Error('Unknown resource'), { status: 404 });
  if (name === 'payments') {
    throw Object.assign(new Error('Payment history is immutable and retained for financial audit'), { status: 409 });
  }
  validateInput(name, req.body || {}, false);
  const fields = config.fields.filter(field => req.body[field] !== undefined);
  if (!fields.length && !(name === 'prescriptions' && req.body.item)) throw Object.assign(new Error('No editable fields supplied'), { status: 400 });
  if (name === 'prescriptions' && req.body.item) {
    validatePrescriptionItem(req.body.item);
    await inTransaction(async connection => {
      const [prescriptions] = await connection.execute('SELECT id FROM prescriptions WHERE id=? FOR UPDATE', [id]);
      if (!prescriptions.length) throw Object.assign(new Error('Prescription not found'), { status: 404 });
      if (fields.length) {
        await connection.execute(`UPDATE prescriptions SET ${fields.map(field => `${field}=?`).join(',')} WHERE id=?`,
          [...fields.map(field => req.body[field]), id]);
      }
      const item = req.body.item;
      if (item.id) {
        const [existingItems] = await connection.execute(
          'SELECT id FROM prescription_items WHERE id=? AND prescription_id=? FOR UPDATE', [item.id, id]);
        if (!existingItems.length) throw Object.assign(new Error('Prescription item not found'), { status: 404 });
        const [updated] = await connection.execute(
          `UPDATE prescription_items SET medicine_id=?, dosage=?, frequency=?, duration=?, quantity=? WHERE id=? AND prescription_id=?`,
          [item.medicine_id, item.dosage, item.frequency || 'As directed', item.duration, item.quantity, item.id, id]);
      } else {
        await connection.execute(
          'INSERT INTO prescription_items (prescription_id, medicine_id, dosage, frequency, duration, quantity) VALUES (?,?,?,?,?,?)',
          [id, item.medicine_id, item.dosage, item.frequency || 'As directed', item.duration, item.quantity]);
      }
    });
  } else if (name === 'appointments') {
    await inTransaction(async connection => {
      const [existing] = await connection.execute(
        'SELECT patient_id, doctor_id, start_at, end_at, status FROM appointments WHERE id=? FOR UPDATE', [id]);
      if (!existing.length) throw Object.assign(new Error('Record not found'), { status: 404 });
      const current = existing[0];
      const next = { ...current, ...req.body };
      const start = new Date(next.start_at);
      const end = new Date(next.end_at);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
        throw Object.assign(new Error('Appointment end time must be after its start time'), { status: 400 });
      }
      const rescheduling = fields.some(field => ['patient_id', 'doctor_id', 'start_at', 'end_at'].includes(field));
      const activeStatuses = ['scheduled', 'checked_in'];
      const reactivating = fields.includes('status')
        && !activeStatuses.includes(current.status) && activeStatuses.includes(next.status);
      if ((rescheduling || reactivating) && next.status !== 'cancelled') {
        const [doctors] = await connection.execute('SELECT availability FROM doctors WHERE id=? FOR UPDATE', [next.doctor_id]);
        if (!doctors.length) throw Object.assign(new Error('Doctor not found'), { status: 404 });
        if (doctors[0].availability !== 'available') {
          throw Object.assign(new Error('This clinician is not currently available for appointments'), { status: 409 });
        }
        await connection.execute('SELECT id FROM patients WHERE id=? FOR UPDATE', [next.patient_id]);
        const [conflicts] = await connection.execute(`
          SELECT id FROM appointments WHERE id != ? AND status != 'cancelled'
            AND (doctor_id=? OR patient_id=?) AND start_at < ? AND end_at > ? LIMIT 1`,
        [id, next.doctor_id, next.patient_id, next.end_at, next.start_at]);
        if (conflicts.length) throw Object.assign(new Error('This patient or doctor already has an appointment at that time'), { status: 409 });
      }
      if (fields.length) {
        await connection.execute(
          `UPDATE appointments SET ${fields.map(field => `${field}=?`).join(',')} WHERE id=?`,
          [...fields.map(field => req.body[field]), id]);
      }
    });
  } else if (name === 'beds') {
    await inTransaction(async connection => {
      const [[bed]] = await connection.execute('SELECT status FROM beds WHERE id=? FOR UPDATE', [id]);
      if (!bed) throw Object.assign(new Error('Record not found'), { status: 404 });
      const [activeAdmissions] = await connection.execute('SELECT id FROM admissions WHERE bed_id=? AND status="admitted" LIMIT 1 FOR UPDATE', [id]);
      if (req.body.status === 'occupied' && bed.status !== 'occupied') {
        throw Object.assign(new Error('Bed occupancy is managed by admissions'), { status: 409 });
      }
      if (activeAdmissions.length && (req.body.status === 'available' || req.body.status === 'maintenance' || fields.includes('ward_id'))) {
        throw Object.assign(new Error("Discharge the active admission before changing this bed's status or ward"), { status: 409 });
      }
      const [updated] = await connection.execute(
        `UPDATE beds SET ${fields.map(field => `${field}=?`).join(',')} WHERE id=?`,
        [...fields.map(field => req.body[field]), id]);
    });
  } else if (name === 'bills' && req.body.total_amount !== undefined) {
    await inTransaction(async connection => {
      const [bills] = await connection.execute('SELECT id FROM bills WHERE id=? FOR UPDATE', [id]);
      if (!bills.length) throw Object.assign(new Error('Record not found'), { status: 404 });
      const [[payments]] = await connection.execute('SELECT COALESCE(SUM(amount),0) AS total FROM payments WHERE bill_id=?', [id]);
      if (Number(payments.total) > 0) throw Object.assign(new Error('A bill total cannot change after payments have been recorded'), { status: 409 });
      await connection.execute(
        `UPDATE bills SET ${fields.map(field => `${field}=?`).join(',')} WHERE id=?`,
        [...fields.map(field => req.body[field]), id]);
    });
  } else if (name === 'admissions') {
    if (req.body.status !== 'discharged' || fields.some(field => !['status', 'discharged_at'].includes(field))) {
      throw Object.assign(new Error('Admissions can only be updated by discharging the patient'), { status: 400 });
    }
    await inTransaction(async connection => {
      const [rows] = await connection.execute('SELECT status FROM admissions WHERE id=? FOR UPDATE', [id]);
      if (!rows.length) throw Object.assign(new Error('Admission not found'), { status: 404 });
      if (rows[0].status !== 'admitted') throw Object.assign(new Error('This admission has already been discharged'), { status: 409 });
      await connection.execute('UPDATE admissions SET status="discharged", discharged_at=COALESCE(?, NOW()) WHERE id=?',
        [req.body.discharged_at || null, id]);
    });
  } else {
    const [updated] = await pool.execute(
      `UPDATE ${config.table} SET ${fields.map(field => `${field}=?`).join(',')} WHERE id=?`,
      [...fields.map(field => req.body[field]), id]);
    if (!updated.affectedRows) {
      const [existing] = await pool.execute(`SELECT id FROM ${config.table} WHERE id=?`, [id]);
      if (!existing.length) throw Object.assign(new Error('Record not found'), { status: 404 });
    }
  }
  res.json({ success: true, data: { id: Number(id) }, message: 'Updated successfully' });
}));

api.delete('/resource/:name/:id', route(async (req, res) => {
  const config = resources[req.params.name];
  if (!config) throw Object.assign(new Error('Unknown resource'), { status: 404 });
  if (['admissions', 'payments'].includes(req.params.name)) {
    throw Object.assign(new Error('This record is retained for clinical and financial audit history'), { status: 409 });
  }
  if (req.params.name === 'patients') {
    const [[related]] = await pool.execute(
      'SELECT (SELECT COUNT(*) FROM appointments WHERE patient_id=?) + (SELECT COUNT(*) FROM medical_records WHERE patient_id=?) + (SELECT COUNT(*) FROM admissions WHERE patient_id=?) AS total',
      [req.params.id, req.params.id, req.params.id]);
    if (Number(related.total)) throw Object.assign(new Error('Patient has linked clinical records and cannot be deleted. Archive or retain this record instead.'), { status: 409 });
  }
  const [deleted] = await pool.execute(`DELETE FROM ${config.table} WHERE id=?`, [req.params.id]);
  if (!deleted.affectedRows) throw Object.assign(new Error('Record not found'), { status: 404 });
  res.json({ success: true, data: { id: Number(req.params.id) }, message: 'Deleted successfully' });
}));
