import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const { Pool } = pg;

export const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || 'rutas_venezuela',
  user: process.env.DB_USER || 'usr_app_rutas',
  password: process.env.DB_PASSWORD ?? '',
});

/**
 * Ejecuta una función dentro de una transacción PostgreSQL (BEGIN / COMMIT / ROLLBACK).
 * Útil para triggers DEFERRABLE INITIALLY DEFERRED y operaciones compuestas.
 */
export async function withTransaction(callback) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
