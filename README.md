# MediCore

MediCore is a full-stack hospital management system with a React/Vite dashboard, Express REST API, and a normalized MySQL/MariaDB database. The interface uses live API data; no browser storage or mock API is used.

## Requirements

- Node.js 20+
- MySQL 8+ or MariaDB 10.6+
- A database user allowed to create/alter tables, views, procedures, and triggers in the selected database

## Run locally

1. Create a database and user (or use an existing local MySQL account). Example:

   ```sql
   CREATE DATABASE medicore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'medicore'@'127.0.0.1' IDENTIFIED BY 'change-me';
   GRANT ALL PRIVILEGES ON medicore.* TO 'medicore'@'127.0.0.1';
   ```

2. Configure and initialize the API:

   ```powershell
   Copy-Item server\.env.example server\.env
   # Set DB_USER, DB_PASSWORD, DB_HOST, and DB_NAME in server\.env
   cmd /c "mysql -h 127.0.0.1 -u medicore -p medicore < server\schema.sql"
   cd server
   npm install
   npm run seed
   npm run dev
   ```

3. In a second terminal, start the frontend:

   ```powershell
   cd client
   npm install
   npm run dev
   ```

Open the Vite URL (normally `http://localhost:5173`). The frontend API base URL can be set with `VITE_API_URL`; it defaults to `http://localhost:4000/api`. The API reads database configuration only from `server/.env`. Never commit that file.

The seed script uses stable fictional emails, license numbers, and bed identifiers, so rerunning it updates the same demo records instead of recreating the core people and inventory. Demo appointments, records, bills, and payments are matched before insertion. For local MySQL 8 with its default authentication, set `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` in `server/.env` for loopback development. For remote MySQL, configure `DB_SSL_CA` with the trusted server CA certificate instead; do not enable public-key retrieval on untrusted networks.

## Modules

Dashboard; patient and doctor directory; appointment scheduling; medical records; prescriptions and medicine inventory; billing and payment history; wards, beds, and admissions. Patient deletion is restricted when clinical history exists. Database constraints also protect linked doctors, records, prescriptions, beds, admissions, bills, and payments.

## API and database references

- REST endpoint details and payload notes: [server/API.md](server/API.md)
- Schema, views, procedures, and triggers: [server/schema.sql](server/schema.sql)
- JOIN, aggregate, subquery, and procedure examples: [server/dbms-demo.sql](server/dbms-demo.sql)

The dashboard derives counts, collected revenue, appointment schedule, patient activity, and occupancy from SQL queries. Appointment conflict checks prevent overlapping visits for the same patient or doctor. Prescriptions, admissions, and payments use database transactions; admission and bill statuses are maintained by triggers.
