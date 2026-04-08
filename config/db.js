require('dotenv').config();
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host:             process.env.DB_HOST     || 'localhost',
  port:             parseInt(process.env.DB_PORT) || 3306,
  database:         process.env.DB_NAME     || 'ecommerce_analytics',
  user:             process.env.DB_USER     || 'root',
  password:         process.env.DB_PASSWORD || '',
  waitForConnections: true,
  connectionLimit:  10,
  queueLimit:       0,
  timezone:         '+00:00',
  connectTimeout:   10000,
});

async function testConnection() {
  try {
    const conn = await pool.getConnection();
    console.log(`✅  MySQL connected  →  ${process.env.DB_NAME}`);
    conn.release();
    return true;
  } catch (err) {
    console.error('❌  MySQL connection failed:', err.message);
    return false;
  }
}

module.exports = { pool, testConnection };
