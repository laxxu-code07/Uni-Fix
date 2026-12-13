import pool from "./db.js";

export async function initializeDatabase() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required. Set it in backend/.env.");
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'student'
        CHECK (role IN ('admin', 'staff', 'student')),
      unique_id VARCHAR(100),
      phone VARCHAR(30),
      department VARCHAR(100),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS unique_id VARCHAR(100);
    ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(30);
    ALTER TABLE users ADD COLUMN IF NOT EXISTS department VARCHAR(100);
  `);

  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS users_unique_id_key
    ON users (unique_id)
    WHERE unique_id IS NOT NULL
  `);
}
