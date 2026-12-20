USE medicore;

-- 1. Multi-table schedule JOIN: upcoming visits with clinician and department.
SELECT s.start_at, s.patient_name, s.doctor_name, s.specialization, s.department, s.status
FROM v_appointment_schedule s
WHERE s.start_at >= NOW()
ORDER BY s.start_at;

-- 2. Aggregate bed occupancy by ward.
SELECT ward, total_beds, occupied_beds, available_beds,
  ROUND(100 * occupied_beds / NULLIF(total_beds, 0), 1) AS occupancy_percent
FROM v_bed_occupancy ORDER BY occupancy_percent DESC;

-- 3. Subquery: patients whose total unpaid balance is above the average patient balance.
SELECT p.id, CONCAT(p.first_name, ' ', p.last_name) AS patient_name,
  SUM(v.balance) AS outstanding_balance
FROM patients p JOIN v_billing_summary v ON v.patient_id=p.id
WHERE v.balance > 0
GROUP BY p.id, p.first_name, p.last_name
HAVING SUM(v.balance) > (
  SELECT AVG(patient_balance) FROM (
    SELECT SUM(balance) AS patient_balance FROM v_billing_summary GROUP BY patient_id
  ) balances
);

-- 4. Window-free monthly collection and outstanding totals (MySQL/MariaDB compatible).
SELECT DATE_FORMAT(paid_at, '%Y-%m') AS month, method, COUNT(*) AS payments,
  SUM(amount) AS collected
FROM payments GROUP BY DATE_FORMAT(paid_at, '%Y-%m'), method ORDER BY month DESC;

-- 5. Stored procedure examples.
CALL sp_patient_visit_history(1);
CALL sp_available_beds(NULL);
