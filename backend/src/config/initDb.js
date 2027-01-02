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
      profile_picture_url TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS unique_id VARCHAR(100);
    ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(30);
    ALTER TABLE users ADD COLUMN IF NOT EXISTS department VARCHAR(100);
    ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_picture_url TEXT;
  `);

  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS users_unique_id_key
    ON users (unique_id)
    WHERE unique_id IS NOT NULL
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS maintenance_requests (
      id SERIAL PRIMARY KEY,
      title VARCHAR(120) NOT NULL,
      description TEXT NOT NULL,
      category VARCHAR(60) NOT NULL,
      location VARCHAR(160) NOT NULL,
      image_path TEXT,
      priority VARCHAR(10) NOT NULL DEFAULT 'normal',
      status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'in_progress', 'resolved')),
      created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    ALTER TABLE maintenance_requests
      ADD COLUMN IF NOT EXISTS image_path TEXT;
    ALTER TABLE maintenance_requests
      ADD COLUMN IF NOT EXISTS priority VARCHAR(10) NOT NULL DEFAULT 'normal';
    UPDATE maintenance_requests SET priority = 'normal' WHERE priority IS NULL;
    ALTER TABLE maintenance_requests ALTER COLUMN priority SET DEFAULT 'normal';
    ALTER TABLE maintenance_requests ALTER COLUMN priority SET NOT NULL;

    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'maintenance_requests_priority_check'
          AND conrelid = 'maintenance_requests'::regclass
      ) THEN
        ALTER TABLE maintenance_requests
          ADD CONSTRAINT maintenance_requests_priority_check
          CHECK (priority IN ('normal', 'high', 'critical'));
      END IF;
    END
    $$;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS maintenance_request_status_history (
      id BIGSERIAL PRIMARY KEY,
      request_id INTEGER NOT NULL REFERENCES maintenance_requests(id) ON DELETE CASCADE,
      from_status VARCHAR(20),
      to_status VARCHAR(20) NOT NULL
        CHECK (to_status IN ('pending', 'in_progress', 'resolved')),
      event_type VARCHAR(20) NOT NULL DEFAULT 'changed'
        CHECK (event_type IN ('created', 'changed', 'snapshot')),
      changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CHECK (from_status IS NULL OR from_status IN ('pending', 'in_progress', 'resolved'))
    )
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS maintenance_request_status_history_request_time_idx
      ON maintenance_request_status_history (request_id, changed_at DESC, id DESC);

    INSERT INTO maintenance_request_status_history (request_id, to_status, event_type, changed_by, changed_at)
    SELECT requests.id, requests.status, 'snapshot', requests.created_by,
           COALESCE(requests.updated_at, requests.created_at)
    FROM maintenance_requests AS requests
    WHERE NOT EXISTS (
      SELECT 1 FROM maintenance_request_status_history AS history
      WHERE history.request_id = requests.id
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS maintenance_request_feedback (
      id BIGSERIAL PRIMARY KEY,
      request_id INTEGER NOT NULL REFERENCES maintenance_requests(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comment VARCHAR(1000) NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CONSTRAINT maintenance_request_feedback_user_request_key UNIQUE (user_id, request_id)
    )
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS maintenance_request_feedback_created_at_idx
      ON maintenance_request_feedback (created_at DESC, id DESC)
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS generated_user_ids (
      unique_id VARCHAR(100) PRIMARY KEY,
      created_by INTEGER NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
      used_by INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
      used_at TIMESTAMPTZ,
      CONSTRAINT generated_user_ids_created_by_fkey
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    ALTER TABLE generated_user_ids
      ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
    UPDATE generated_user_ids
      SET expires_at = created_at + INTERVAL '30 days'
      WHERE expires_at IS NULL;
    ALTER TABLE generated_user_ids
      ALTER COLUMN expires_at SET DEFAULT (NOW() + INTERVAL '30 days');
    ALTER TABLE generated_user_ids
      ALTER COLUMN expires_at SET NOT NULL;
  `);

  await pool.query(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'generated_user_ids_created_by_fkey'
          AND conrelid = 'generated_user_ids'::regclass
          AND confdeltype <> 'c'
      ) THEN
        ALTER TABLE generated_user_ids DROP CONSTRAINT generated_user_ids_created_by_fkey;
      END IF;
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'generated_user_ids_created_by_fkey'
          AND conrelid = 'generated_user_ids'::regclass
      ) THEN
        ALTER TABLE generated_user_ids
          ADD CONSTRAINT generated_user_ids_created_by_fkey
          FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE;
      END IF;
    END
    $$;
  `);
}
