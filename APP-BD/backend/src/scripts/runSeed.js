import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const seedPath = path.resolve(__dirname, '../../../database/seed_datos_prueba.sql');
  const sql = await fs.readFile(seedPath, 'utf8');
  await pool.query(sql);
  console.log('[Seed] Datos de prueba cargados correctamente en rutas_venezuela.');
  await pool.end();
}

main().catch((err) => {
  console.error('[Seed Error]', err);
  process.exit(1);
});
