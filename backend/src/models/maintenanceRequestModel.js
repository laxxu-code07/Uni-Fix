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
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `INSERT INTO maintenance_requests
         (title, description, category, location, created_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${REQUEST_COLUMNS}`,
      [title, description, category, location, userId],
    );
    const request = result.rows[0];
    await client.query(
      `INSERT INTO maintenance_request_status_history
         (request_id, from_status, to_status, event_type, changed_by)
       VALUES ($1, NULL, $2, 'created', $3)`,
      [request.id, request.status, userId],
    );
    await client.query("COMMIT");
    return request;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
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

export async function updateAdminRequest(id, values, adminId) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query(
      `SELECT status FROM maintenance_requests WHERE id = $1 FOR UPDATE`,
      [id],
    );
    if (!current.rowCount) {
      await client.query("COMMIT");
      return null;
    }
    const previousStatus = current.rows[0].status;
    const result = await client.query(
      `UPDATE maintenance_requests
       SET title = $1, description = $2, category = $3, location = $4,
           status = $5, priority = $6, updated_at = NOW()
       WHERE id = $7
       RETURNING ${REQUEST_COLUMNS}`,
      [values.title, values.description, values.category, values.location, values.status, values.priority, id],
    );
    if (previousStatus !== values.status) {
      await client.query(
        `INSERT INTO maintenance_request_status_history
           (request_id, from_status, to_status, event_type, changed_by)
         VALUES ($1, $2, $3, 'changed', $4)`,
        [id, previousStatus, values.status, adminId],
      );
    }
    await client.query("COMMIT");
    return result.rows[0] ?? null;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function findRequestStatusHistory({ userId, role }) {
  const ownerFilter = role === "admin" ? "" : "WHERE requests.created_by = $1";
  const result = await pool.query(
    `SELECT history.id, history.request_id, requests.title, requests.location,
            history.from_status, history.to_status, history.event_type,
            history.changed_at, actor.name AS changed_by_name
     FROM maintenance_request_status_history AS history
     JOIN maintenance_requests AS requests ON requests.id = history.request_id
     LEFT JOIN users AS actor ON actor.id = history.changed_by
     ${ownerFilter}
     ORDER BY history.changed_at DESC, history.id DESC`,
    role === "admin" ? [] : [userId],
  );
  return result.rows;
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
