import 'dotenv/config';
import { pool } from './db.js';

const departments = [
  ['Cardiology', 'Heart and vascular care', '#f0826c'],
  ['Neurology', 'Brain and nervous system', '#8e8ce8'],
  ['Orthopedics', 'Bone and joint care', '#e3b35a'],
  ['Pediatrics', 'Care for infants and children', '#62b8a8'],
  ['General Medicine', 'Primary and preventive care', '#6d9ce5']
];

const patientData = [
  ['Olivia','Bennett','1990-04-12','female','A+','+1 415 555 0101','olivia.bennett@example.test','18 Juniper Lane','Mia Bennett · +1 415 555 0191','Penicillin'],
  ['Ethan','Cole','1984-11-03','male','O+','+1 415 555 0102','ethan.cole@example.test','42 Harbor Street','Noah Cole · +1 415 555 0192','None known'],
  ['Amara','Okafor','1997-07-26','female','B+','+1 415 555 0103','amara.okafor@example.test','8 Willow Court','Chidi Okafor · +1 415 555 0193','Latex'],
  ['Lucas','Reed','1975-02-19','male','AB+','+1 415 555 0104','lucas.reed@example.test','6 Orchard Road','Evan Reed · +1 415 555 0194','None known'],
  ['Sofia','Martinez','2001-09-08','female','O-','+1 415 555 0105','sofia.martinez@example.test','73 Park Avenue','Elena Martinez · +1 415 555 0195','Sulfa drugs'],
  ['Mason','Foster','1968-05-14','male','A-','+1 415 555 0106','mason.foster@example.test','11 Cedar Way','Lily Foster · +1 415 555 0196','None known'],
  ['Priya','Shah','1993-12-01','female','B-','+1 415 555 0107','priya.shah@example.test','205 Lakeview Drive','Asha Shah · +1 415 555 0197','Peanuts'],
  ['Noah','Kim','1988-03-22','male','AB-','+1 415 555 0108','noah.kim@example.test','9 Bayberry Circle','Jin Kim · +1 415 555 0198','None known'],
  ['Isabella','Brooks','1979-08-16','female','A+','+1 415 555 0109','isabella.brooks@example.test','91 Summit Avenue','Grace Brooks · +1 415 555 0199','Shellfish'],
  ['Aiden','Price','2004-01-30','male','O+','+1 415 555 0110','aiden.price@example.test','14 Meadow Lane','Ruth Price · +1 415 555 0200','None known'],
  ['Zara','Hassan','1990-06-05','female','B+','+1 415 555 0111','zara.hassan@example.test','7 Garden Terrace','Samira Hassan · +1 415 555 0201','None known'],
  ['James','Wright','1959-10-28','male','O-','+1 415 555 0112','james.wright@example.test','60 Redwood Street','Emma Wright · +1 415 555 0202','Aspirin'],
  ['Maya','Patel','1982-02-11','female','AB+','+1 415 555 0113','maya.patel@example.test','24 Sunrise Boulevard','Nina Patel · +1 415 555 0203','None known'],
  ['Leo','Anderson','1999-04-03','male','A+','+1 415 555 0114','leo.anderson@example.test','3 Brookside Place','Oliver Anderson · +1 415 555 0204','None known'],
  ['Chloe','Nguyen','1972-12-20','female','B-','+1 415 555 0115','chloe.nguyen@example.test','88 Cypress Road','Linh Nguyen · +1 415 555 0205','Iodine']
];

const doctorsData = [
  ['Sienna','Park','Cardiology','sienna.park@medicore.test','LIC-1001','+1 415 555 1001',240],
  ['Gabriel','Stone','Neurology','gabriel.stone@medicore.test','LIC-1002','+1 415 555 1002',220],
  ['Nina','Desai','Orthopedics','nina.desai@medicore.test','LIC-1003','+1 415 555 1003',200],
  ['Henry','Rivera','Pediatrics','henry.rivera@medicore.test','LIC-1004','+1 415 555 1004',180],
  ['Amelia','Chen','General Medicine','amelia.chen@medicore.test','LIC-1005','+1 415 555 1005',150],
  ['Theo','Williams','Cardiology','theo.williams@medicore.test','LIC-1006','+1 415 555 1006',210],
  ['Layla','Johnson','Neurology','layla.johnson@medicore.test','LIC-1007','+1 415 555 1007',230],
  ['Arjun','Kapoor','Orthopedics','arjun.kapoor@medicore.test','LIC-1008','+1 415 555 1008',195]
];

async function one(sql, values = []) {
  const [rows] = await pool.execute(sql, values);
  return rows[0];
}

async function seed() {
  const departmentIds = {};
  for (const [name, description, color] of departments) {
    await pool.execute('INSERT INTO departments (name,description,color) VALUES (?,?,?) ON DUPLICATE KEY UPDATE description=VALUES(description), color=VALUES(color)', [name, description, color]);
    departmentIds[name] = (await one('SELECT id FROM departments WHERE name=?', [name])).id;
  }
  const patientIds = [];
  for (const p of patientData) {
    await pool.execute(`INSERT INTO patients (first_name,last_name,date_of_birth,gender,blood_type,phone,email,address,emergency_contact,allergies)
      VALUES (?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE first_name=VALUES(first_name),last_name=VALUES(last_name)`, p);
    patientIds.push((await one('SELECT id FROM patients WHERE email=?', [p[6]])).id);
  }
  const doctorIds = [];
  for (const [first, last, dept, email, license, phone, fee] of doctorsData) {
    await pool.execute(`INSERT INTO doctors (department_id,first_name,last_name,specialization,phone,email,license_number,consultation_fee)
      VALUES (?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE department_id=VALUES(department_id),first_name=VALUES(first_name),last_name=VALUES(last_name)`,
    [departmentIds[dept], first, last, dept, phone, email, license, fee]);
    doctorIds.push((await one('SELECT id FROM doctors WHERE license_number=?', [license])).id);
  }

  const appointmentIds = [];
  for (let i = 0; i < 24; i++) {
    const patientId = patientIds[i % patientIds.length];
    const doctorId = doctorIds[i % doctorIds.length];
    const dayOffset = Math.floor(i / 8) - 1;
    const hour = 9 + Math.floor(i / 8);
    const day = new Date();
    day.setDate(day.getDate() + dayOffset);
    const start = `${day.toISOString().slice(0, 10)} ${String(hour).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}:00`;
    const end = new Date(new Date(`${start.replace(' ', 'T')}Z`).getTime() + 30 * 60000).toISOString().slice(0, 19).replace('T', ' ');
    const existing = await one('SELECT id FROM appointments WHERE patient_id=? AND doctor_id=? AND start_at=?', [patientId, doctorId, start]);
    if (existing) { appointmentIds.push(existing.id); continue; }
    const [result] = await pool.execute(`INSERT INTO appointments (patient_id,doctor_id,start_at,end_at,reason,status)
      VALUES (?,?,?,?,?,?)`, [patientId, doctorId, start, end,
      ['Annual wellness review','Follow-up consultation','Cardiac screening','New patient consultation'][i % 4],
      dayOffset < 0 ? 'completed' : i % 9 === 0 ? 'checked_in' : 'scheduled']);
    appointmentIds.push(result.insertId);
  }

  const recordIds = [];
  for (let i = 0; i < 10; i++) {
    const appointmentId = appointmentIds[i];
    const appointment = await one('SELECT patient_id,doctor_id,start_at FROM appointments WHERE id=?', [appointmentId]);
    let record = await one('SELECT id FROM medical_records WHERE appointment_id=?', [appointmentId]);
    if (!record) {
      const [created] = await pool.execute(`INSERT INTO medical_records (patient_id,doctor_id,appointment_id,recorded_at,diagnosis,observations,treatment,follow_up_date)
        VALUES (?,?,?,?,?,?,?,DATE_ADD(CURDATE(), INTERVAL 30 DAY))`,
      [appointment.patient_id, appointment.doctor_id, appointmentId, appointment.start_at,
        ['Essential hypertension','Seasonal allergic rhinitis','Acute lower back pain','Migraine without aura','Routine wellness examination'][i % 5],
        'Patient is stable. Vitals reviewed and discussed during visit.',
        'Lifestyle guidance and follow-up as indicated.']);
      record = { id: created.insertId };
    }
    recordIds.push(record.id);
  }

  const medicineData = [
    ['Amlodipine','Cardiovascular','5 mg',8.5,120], ['Lisinopril','Cardiovascular','10 mg',6.25,85],
    ['Cetirizine','Allergy','10 mg',4.2,150], ['Ibuprofen','Pain relief','400 mg',3.75,200],
    ['Amoxicillin','Antibiotic','500 mg',12.4,90], ['Metformin','Endocrine','500 mg',7.9,110],
    ['Omeprazole','Gastrointestinal','20 mg',5.5,75], ['Vitamin D3','Supplement','1000 IU',9.1,130]
  ];
  const medicineIds = [];
  for (const medicine of medicineData) {
    await pool.execute(`INSERT INTO medicines (name,category,strength,unit_price,stock_quantity) VALUES (?,?,?,?,?)
      ON DUPLICATE KEY UPDATE category=VALUES(category),unit_price=VALUES(unit_price),stock_quantity=VALUES(stock_quantity)`, medicine);
    medicineIds.push((await one('SELECT id FROM medicines WHERE name=? AND strength=?', [medicine[0], medicine[2]])).id);
  }

  for (let i = 0; i < 8; i++) {
    const patientId = patientIds[i];
    const doctorId = doctorIds[i % doctorIds.length];
    const day = new Date();
    day.setDate(day.getDate() - (i + 1));
    const date = `${day.toISOString().slice(0, 10)} 10:30:00`;
    let prescription = await one('SELECT id FROM prescriptions WHERE patient_id=? AND doctor_id=? AND issued_at=?', [patientId, doctorId, date]);
    if (!prescription) {
      const [created] = await pool.execute(`INSERT INTO prescriptions (patient_id,doctor_id,medical_record_id,issued_at,instructions)
        VALUES (?,?,?,?,?)`, [patientId, doctorId, recordIds[i % recordIds.length], date, 'Take with water. Contact the clinic if symptoms change.']);
      prescription = { id: created.insertId };
      await pool.execute(`INSERT INTO prescription_items (prescription_id,medicine_id,dosage,frequency,duration,quantity)
        VALUES (?,?,?,?,?,?)`, [prescription.id, medicineIds[i % medicineIds.length], '1 tablet', 'Once daily', '14 days', 14]);
    }
  }

  const wardData = [['North Wing','general','1'],['Critical Care','icu','2'],['Family Suite','maternity','3'],['Children’s Ward','pediatric','2'],['Recovery House','recovery','1']];
  const wardIds = [];
  for (const ward of wardData) {
    await pool.execute('INSERT INTO wards (name,ward_type,floor) VALUES (?,?,?) ON DUPLICATE KEY UPDATE ward_type=VALUES(ward_type),floor=VALUES(floor)', ward);
    wardIds.push((await one('SELECT id FROM wards WHERE name=?', [ward[0]])).id);
  }
  const bedIds = [];
  for (let w = 0; w < wardIds.length; w++) {
    for (let b = 1; b <= 6; b++) {
      const number = `${String.fromCharCode(65 + w)}-${String(b).padStart(2, '0')}`;
      await pool.execute(`INSERT INTO beds (ward_id,bed_number,status) VALUES (?,?,?)
        ON DUPLICATE KEY UPDATE bed_number=VALUES(bed_number)`, [wardIds[w], number, 'available']);
      bedIds.push((await one('SELECT id FROM beds WHERE ward_id=? AND bed_number=?', [wardIds[w], number])).id);
    }
  }
  for (let i = 0; i < 4; i++) {
    const existing = await one('SELECT id FROM admissions WHERE patient_id=? AND status="admitted"', [patientIds[i]]);
    if (!existing) {
      const [freeBeds] = await pool.execute('SELECT id FROM beds WHERE status="available" ORDER BY id LIMIT 1');
      if (freeBeds.length) {
        await pool.execute(`INSERT INTO admissions (patient_id,bed_id,doctor_id,admitted_at,diagnosis,status)
          VALUES (?,?,?,DATE_SUB(NOW(), INTERVAL ? DAY),?,'admitted')`,
        [patientIds[i], freeBeds[0].id, doctorIds[i], i + 1, ['Post-operative observation','Cardiac monitoring','Orthopedic recovery','Pediatric observation'][i]]);
      }
    }
  }

  for (let i = 0; i < 12; i++) {
    const description = ['Consultation and diagnostics','Annual wellness visit','Imaging and specialist review'][i % 3];
    const monthOffset = i % 6;
    let bill = await one('SELECT id FROM bills WHERE patient_id=? AND description=?', [patientIds[i % patientIds.length], description]);
    if (!bill) {
      const [created] = await pool.execute(`INSERT INTO bills (patient_id,appointment_id,issued_at,due_date,description,total_amount,status)
        VALUES (?,?,DATE_SUB(NOW(), INTERVAL ? MONTH),DATE_ADD(CURDATE(), INTERVAL 14 DAY),?,?, 'unpaid')`,
      [patientIds[i % patientIds.length], appointmentIds[i], monthOffset, description, [185, 240, 95, 320][i % 4]]);
      bill = { id: created.insertId };
    } else {
      await pool.execute('UPDATE bills SET issued_at=DATE_SUB(NOW(), INTERVAL ? MONTH) WHERE id=?', [monthOffset, bill.id]);
    }
    const reference = `DEMO-PAY-${String(bill.id).padStart(5, '0')}`;
    if (i % 3 !== 0) {
      const billRow = await one('SELECT total_amount FROM bills WHERE id=?', [bill.id]);
      const paymentAmount = Number((billRow.total_amount * (i % 3 === 1 ? 0.5 : 1)).toFixed(2));
      const existingPayment = await one('SELECT id FROM payments WHERE reference=?', [reference]);
      if (existingPayment) {
        await pool.execute('UPDATE payments SET amount=?,paid_at=DATE_SUB(NOW(), INTERVAL ? MONTH) WHERE id=?',
          [paymentAmount, monthOffset, existingPayment.id]);
      } else {
        await pool.execute('INSERT INTO payments (bill_id,amount,method,reference,paid_at) VALUES (?,?,?,?,DATE_SUB(NOW(), INTERVAL ? MONTH))',
          [bill.id, paymentAmount, i % 2 ? 'card' : 'insurance', reference, monthOffset]);
      }
    }
  }

  console.log('Seed complete: 15 patients, 8 doctors, 24 appointments, clinical records, prescriptions, beds, admissions, bills, and payments.');
}

seed().catch(error => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
}).finally(() => pool.end());
