import mariadb from 'mariadb';
import dotenv from 'dotenv';
dotenv.config();

export const pool = mariadb.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'jewelry_shop',
  connectionLimit: 10,
  bigIntAsNumber: true,
  decimalAsNumber: true
});
export async function query<T = any>(sql: string, values: any[] = []): Promise<T> {
  let conn;
  try {
    conn = await pool.getConnection();
    return await conn.query(sql, values);
  } finally {
    if (conn) conn.release();
  }
}
