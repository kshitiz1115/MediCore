import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { api } from './api.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',') || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));
app.use('/api', api);
app.use((_req, res) => res.status(404).json({ success: false, error: 'Route not found' }));
app.use((error, _req, res, _next) => {
  const conflictErrors = ['ER_DUP_ENTRY', 'ER_NO_REFERENCED_ROW_2', 'ER_ROW_IS_REFERENCED_2'];
  const invalidErrors = ['ER_CHECK_CONSTRAINT_VIOLATED', 'ER_DATA_TOO_LONG', 'ER_BAD_NULL_ERROR', 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD', 'ER_TRUNCATED_WRONG_VALUE', 'ER_DATA_OUT_OF_RANGE', 'WARN_DATA_TRUNCATED', 'ER_NO_DEFAULT_FOR_FIELD'];
  const status = error.status || (conflictErrors.includes(error.code) ? 409 : invalidErrors.includes(error.code) ? 400 : 500);
  const message = status === 500 ? 'Unexpected server error' : error.message;
  if (status === 500) console.error(error);
  res.status(status).json({ success: false, error: message });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, '127.0.0.1', () => console.log(`MediCore API listening on http://localhost:${port}`));
