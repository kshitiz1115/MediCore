USE medicore;

CREATE TABLE IF NOT EXISTS departments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description VARCHAR(255),
  color VARCHAR(16) NOT NULL DEFAULT '#28b8a7',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS doctors (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  department_id INT UNSIGNED NOT NULL,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  specialization VARCHAR(120) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  license_number VARCHAR(80) NOT NULL UNIQUE,
  availability ENUM('available','on_leave','unavailable') NOT NULL DEFAULT 'available',
  consultation_fee DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (consultation_fee >= 0),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_doctors_department FOREIGN KEY (department_id) REFERENCES departments(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_doctors_department (department_id),
  INDEX idx_doctors_specialization (specialization)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS patients (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  date_of_birth DATE NOT NULL,
  gender ENUM('female','male','non_binary','prefer_not_to_say') NOT NULL,
  blood_type ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-','Unknown') NOT NULL DEFAULT 'Unknown',
  phone VARCHAR(32) NOT NULL,
  email VARCHAR(190) UNIQUE,
  address VARCHAR(255),
  emergency_contact VARCHAR(120),
  allergies TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_patients_name (last_name, first_name),
  INDEX idx_patients_phone (phone)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS appointments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  patient_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED NOT NULL,
  start_at DATETIME NOT NULL,
  end_at DATETIME NOT NULL,
  reason VARCHAR(255) NOT NULL,
  status ENUM('scheduled','checked_in','completed','cancelled','no_show') NOT NULL DEFAULT 'scheduled',
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_appointment_time CHECK (end_at > start_at),
  CONSTRAINT fk_appointments_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_appointments_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_appointments_start (start_at),
  INDEX idx_appointments_doctor_time (doctor_id, start_at, end_at, status),
  INDEX idx_appointments_patient_time (patient_id, start_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS medical_records (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  patient_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED NOT NULL,
  appointment_id INT UNSIGNED UNIQUE,
  recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  diagnosis VARCHAR(255) NOT NULL,
  observations TEXT,
  treatment TEXT,
  follow_up_date DATE,
  CONSTRAINT fk_records_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_records_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_records_appointment FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_records_patient_date (patient_id, recorded_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS medicines (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(140) NOT NULL,
  category VARCHAR(100) NOT NULL,
  strength VARCHAR(80) NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  stock_quantity INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_medicine_name_strength (name, strength),
  INDEX idx_medicine_category (category)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS prescriptions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  patient_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED NOT NULL,
  medical_record_id INT UNSIGNED,
  issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  instructions TEXT,
  CONSTRAINT fk_prescriptions_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_prescriptions_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_prescriptions_record FOREIGN KEY (medical_record_id) REFERENCES medical_records(id) ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_prescription_patient_date (patient_id, issued_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS prescription_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  prescription_id INT UNSIGNED NOT NULL,
  medicine_id INT UNSIGNED NOT NULL,
  dosage VARCHAR(100) NOT NULL,
  frequency VARCHAR(100) NOT NULL,
  duration VARCHAR(100) NOT NULL,
  quantity INT UNSIGNED NOT NULL CHECK (quantity > 0),
  CONSTRAINT fk_items_prescription FOREIGN KEY (prescription_id) REFERENCES prescriptions(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_items_medicine FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_items_prescription (prescription_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS wards (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  ward_type ENUM('general','icu','maternity','pediatric','recovery','private') NOT NULL,
  floor VARCHAR(30),
  description VARCHAR(255)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS beds (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ward_id INT UNSIGNED NOT NULL,
  bed_number VARCHAR(30) NOT NULL,
  status ENUM('available','occupied','maintenance') NOT NULL DEFAULT 'available',
  CONSTRAINT fk_beds_ward FOREIGN KEY (ward_id) REFERENCES wards(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  UNIQUE KEY uq_bed_ward_number (ward_id, bed_number),
  INDEX idx_beds_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admissions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  patient_id INT UNSIGNED NOT NULL,
  bed_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED NOT NULL,
  admitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  discharged_at DATETIME,
  diagnosis VARCHAR(255) NOT NULL,
  status ENUM('admitted','discharged') NOT NULL DEFAULT 'admitted',
  CONSTRAINT chk_admission_dates CHECK (discharged_at IS NULL OR discharged_at >= admitted_at),
  CONSTRAINT fk_admissions_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_admissions_bed FOREIGN KEY (bed_id) REFERENCES beds(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_admissions_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_admissions_status (status, admitted_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bills (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  patient_id INT UNSIGNED NOT NULL,
  appointment_id INT UNSIGNED,
  issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  due_date DATE,
  description VARCHAR(255) NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL CHECK (total_amount >= 0),
  status ENUM('unpaid','partial','paid','overdue') NOT NULL DEFAULT 'unpaid',
  CONSTRAINT fk_bills_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_bills_appointment FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_bills_patient_date (patient_id, issued_at),
  INDEX idx_bills_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  bill_id INT UNSIGNED NOT NULL,
  amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
  method ENUM('card','cash','bank_transfer','insurance','mobile_money') NOT NULL,
  reference VARCHAR(120),
  paid_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_bill FOREIGN KEY (bill_id) REFERENCES bills(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_payments_bill_date (bill_id, paid_at)
) ENGINE=InnoDB;

CREATE OR REPLACE VIEW v_appointment_schedule AS
SELECT a.id AS appointment_id, a.start_at, a.end_at, a.status, a.reason,
  p.id AS patient_id, CONCAT(p.first_name,' ',p.last_name) AS patient_name,
  d.id AS doctor_id, CONCAT(d.first_name,' ',d.last_name) AS doctor_name, d.specialization, dep.name AS department
FROM appointments a JOIN patients p ON p.id=a.patient_id
JOIN doctors d ON d.id=a.doctor_id JOIN departments dep ON dep.id=d.department_id;

CREATE OR REPLACE VIEW v_bed_occupancy AS
SELECT w.id AS ward_id, w.name AS ward, w.ward_type, COUNT(b.id) AS total_beds,
  SUM(b.status='occupied') AS occupied_beds, SUM(b.status='available') AS available_beds
FROM wards w LEFT JOIN beds b ON b.ward_id=w.id GROUP BY w.id, w.name, w.ward_type;

CREATE OR REPLACE VIEW v_billing_summary AS
SELECT b.id AS bill_id, b.patient_id, CONCAT(p.first_name,' ',p.last_name) AS patient_name,
  b.description, b.issued_at, b.due_date, b.total_amount, COALESCE(SUM(pay.amount),0) AS paid_amount,
  b.total_amount-COALESCE(SUM(pay.amount),0) AS balance, b.status
FROM bills b JOIN patients p ON p.id=b.patient_id LEFT JOIN payments pay ON pay.bill_id=b.id
GROUP BY b.id, p.id, p.first_name, p.last_name, b.description, b.issued_at, b.due_date, b.total_amount, b.status;

CREATE OR REPLACE VIEW v_patient_clinical_summary AS
SELECT p.id AS patient_id, CONCAT(p.first_name,' ',p.last_name) AS patient_name,
  COUNT(DISTINCT a.id) AS appointment_count, COUNT(DISTINCT mr.id) AS record_count,
  MAX(mr.recorded_at) AS last_visit
FROM patients p LEFT JOIN appointments a ON a.patient_id=p.id
LEFT JOIN medical_records mr ON mr.patient_id=p.id GROUP BY p.id, p.first_name, p.last_name;

DROP PROCEDURE IF EXISTS sp_patient_visit_history;
DROP PROCEDURE IF EXISTS sp_available_beds;
DROP TRIGGER IF EXISTS trg_admission_insert;
DROP TRIGGER IF EXISTS trg_admission_update;
DROP TRIGGER IF EXISTS trg_payment_insert;
DELIMITER //
CREATE PROCEDURE sp_patient_visit_history(IN p_patient_id INT UNSIGNED)
BEGIN
  SELECT mr.recorded_at, mr.diagnosis, mr.observations, mr.treatment,
    CONCAT(d.first_name,' ',d.last_name) AS doctor_name
  FROM medical_records mr JOIN doctors d ON d.id=mr.doctor_id
  WHERE mr.patient_id=p_patient_id ORDER BY mr.recorded_at DESC;
END//

CREATE PROCEDURE sp_available_beds(IN p_ward_id INT UNSIGNED)
BEGIN
  SELECT b.id, b.bed_number, w.name AS ward, w.ward_type
  FROM beds b JOIN wards w ON w.id=b.ward_id
  WHERE b.status='available' AND (p_ward_id IS NULL OR b.ward_id=p_ward_id)
  ORDER BY w.name, b.bed_number;
END//

CREATE TRIGGER trg_admission_insert AFTER INSERT ON admissions
FOR EACH ROW
BEGIN
  IF NEW.status='admitted' THEN UPDATE beds SET status='occupied' WHERE id=NEW.bed_id; END IF;
END//

CREATE TRIGGER trg_admission_update AFTER UPDATE ON admissions
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status AND NEW.status='discharged' THEN
    UPDATE beds SET status='available' WHERE id=NEW.bed_id;
  ELSEIF OLD.bed_id <> NEW.bed_id AND NEW.status='admitted' THEN
    UPDATE beds SET status='available' WHERE id=OLD.bed_id;
    UPDATE beds SET status='occupied' WHERE id=NEW.bed_id;
  END IF;
END//

CREATE TRIGGER trg_payment_insert AFTER INSERT ON payments
FOR EACH ROW
BEGIN
  UPDATE bills SET status=CASE
    WHEN (SELECT COALESCE(SUM(amount),0) FROM payments WHERE bill_id=NEW.bill_id) >= total_amount THEN 'paid'
    ELSE 'partial' END
  WHERE id=NEW.bill_id;
END//
DELIMITER ;
