# MediCore API

Base URL: `http://localhost:4000/api`. Every response is JSON. Success responses use `{ "success": true, "data": ... }`; errors use `{ "success": false, "error": "..." }`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | API and MySQL health check |
| GET | `/dashboard` | Live KPI, revenue, activity, schedule, and occupancy aggregates |
| GET | `/resource/:name?search=` | List/search departments, patients, doctors, appointments, medical-records, medicines, prescriptions, wards, beds, admissions, bills, or payments |
| POST | `/resource/:name` | Create a resource |
| PUT | `/resource/:name/:id` | Update a resource |
| DELETE | `/resource/:name/:id` | Delete a resource when referential-integrity rules permit |
| GET | `/prescriptions/:id/items` | Read prescription medicine details |

Appointment create/update accepts `patient_id`, `doctor_id`, `start_at`, `end_at`, `reason`, `status`, and `notes`. Updates may change only the supplied fields; send `{ "status": "cancelled" }` to cancel while retaining the appointment record. Overlapping bookings for either the doctor or patient return `409 Conflict`; clinicians marked on leave or unavailable cannot receive new/rescheduled visits. Prescription creation additionally accepts `items: [{ medicine_id, dosage, frequency, duration, quantity }]` and saves the prescription and its items in one transaction. Payment creation accepts `bill_id`, `amount`, `method`, and optional `reference`, rejects overpayment, and uses a transaction. Payment history cannot be updated or deleted. Admission creation requires a currently available `bed_id`; discharge is `PUT /resource/admissions/:id` with `{ "status": "discharged" }`. A patient with linked clinical records cannot be deleted.

Patient creation may include `medical_details: { previous_history, diagnosis, doctor_id, treatment }`. When any medical detail is supplied, `doctor_id` and `diagnosis` are required; previous history and treatment are optional. The patient and its linked medical record are created in one transaction, with history stored as `medical_records.observations` and treatment stored as `medical_records.treatment`. Omit `medical_details` to register a patient without a consultation record.

Editing a prescription can include `item: { id, medicine_id, dosage, frequency, duration, quantity }` to update one linked medication in the same transaction. Admissions and payment records are retained for audit history; discharge admissions instead of deleting them, and do not delete or edit payments. Bill totals are locked from editing after a payment has been recorded.

Supported payment methods: `card`, `cash`, `bank_transfer`, `insurance`, `mobile_money`. Appointment statuses: `scheduled`, `checked_in`, `completed`, `cancelled`, `no_show`.
