import cors from 'cors';
import express from 'express';
import { pool } from './config/db.js';
import apiRouter from './modules/index.js';

const app = express();
const PORT = Number(process.env.PORT || 4100);

app.use(cors());
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try {
    const dbRes = await pool.query(
      'SELECT current_database() AS db, current_user AS db_user, NOW() AS server_time'
    );
    res.json({ ok: true, status: 'up', ...dbRes.rows[0] });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.use('/api', apiRouter);

app.use((_req, res) => {
  res.status(404).json({ ok: false, error: 'Ruta de API no encontrada.' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[API Reportes RutasVenezuela] Escuchando en http://localhost:${PORT}`);
});
