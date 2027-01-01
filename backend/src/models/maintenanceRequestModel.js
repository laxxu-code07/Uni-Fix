import pool from "../config/db.js";

const REQUEST_COLUMNS =
  "id, title, description, category, location, priority, status, created_by, created_at, updated_at";

export async function findAllRequests({ userId, role }) {
  const result = role === "admin"
    ? await pool.query(`SELECT ${REQUEST_COLUMNS} FROM maintenance_requests ORDER BY created_at DESC`)
    : await pool.query(
        `SELECT ${REQUEST_COLUMNS} FROM maintenance_requests
         WHERE created_by = $1 ORDER BY created_at DESC`,
        [userId],
      );
  return result.rows;
}

export async function findRequestById(id) {
  const result = await pool.query(
    `SELECT ${REQUEST_COLUMNS} FROM maintenance_requests WHERE id = $1`,
    [id],
  );
  return result.rows[0] ?? null;
}

export async function createRequest({ title, description, category, location, userId }) {
  const result = await pool.query(
    `INSERT INTO maintenance_requests
       (title, description, category, location, created_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${REQUEST_COLUMNS}`,
    [title, description, category, location, userId],
  );
  return result.rows[0];
}

export async function updateOwnRequest(id, values, userId) {
  const result = await pool.query(
    `UPDATE maintenance_requests
     SET title = $1, description = $2, category = $3, location = $4,
         updated_at = NOW()
     WHERE id = $5 AND created_by = $6 AND status = 'pending'
     RETURNING ${REQUEST_COLUMNS}`,
    [values.title, values.description, values.category, values.location, id, userId],
  );
  return result.rows[0] ?? null;
}

export async function updateAdminRequest(id, values) {
  const result = await pool.query(
    `UPDATE maintenance_requests
     SET title = $1, description = $2, category = $3, location = $4,
         status = $5, priority = $6, updated_at = NOW()
     WHERE id = $7
     RETURNING ${REQUEST_COLUMNS}`,
    [values.title, values.description, values.category, values.location, values.status, values.priority, id],
  );
  return result.rows[0] ?? null;
}

export async function updateRequestStatus(id, status) {
  const result = await pool.query(
    `UPDATE maintenance_requests
     SET status = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING ${REQUEST_COLUMNS}`,
    [status, id],
  );
  return result.rows[0] ?? null;
}

export async function deleteOwnRequest(id, userId) {
  const result = await pool.query(
    `DELETE FROM maintenance_requests
     WHERE id = $1 AND created_by = $2 AND status = 'pending'
     RETURNING ${REQUEST_COLUMNS}`,
    [id, userId],
  );
  return result.rows[0] ?? null;
}

export async function deleteRequest(id) {
  const result = await pool.query(
    `DELETE FROM maintenance_requests WHERE id = $1
     RETURNING ${REQUEST_COLUMNS}`,
    [id],
  );
  return result.rows[0] ?? null;
}
