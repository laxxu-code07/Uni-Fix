import pool from "../config/db.js";

const REQUEST_COLUMNS =
  "id, title, description, category, location, image_path, priority, status, created_by, created_at, updated_at";
const ADMIN_REQUEST_COLUMNS =
  "maintenance_requests.id, maintenance_requests.title, maintenance_requests.description, maintenance_requests.category, maintenance_requests.location, maintenance_requests.image_path, maintenance_requests.priority, maintenance_requests.status, maintenance_requests.created_by, maintenance_requests.created_at, maintenance_requests.updated_at";

export async function findAllRequests({ userId, role }) {
  const result = role === "admin"
    ? await pool.query(
        `SELECT ${ADMIN_REQUEST_COLUMNS}, users.name AS submitter_name, users.email AS submitter_email
         FROM maintenance_requests
         JOIN users ON users.id = maintenance_requests.created_by
         ORDER BY maintenance_requests.created_at DESC, maintenance_requests.id DESC`,
      )
    : await pool.query(
        `SELECT ${REQUEST_COLUMNS} FROM maintenance_requests
         WHERE created_by = $1 ORDER BY created_at DESC`,
        [userId],
      );
  if (role === "admin" || result.rows.length === 0) return result.rows;

  const feedbackResult = await pool.query(
    `SELECT request_id, rating, comment, created_at
     FROM maintenance_request_feedback
     WHERE user_id = $1 AND request_id = ANY($2)`,
    [userId, result.rows.map((request) => request.id)],
  );
  const feedbackByRequest = new Map(feedbackResult.rows.map((feedback) => [feedback.request_id, feedback]));
  return result.rows.map((request) => ({
    ...request,
    feedback: feedbackByRequest.get(request.id) ?? null,
  }));
}

export async function findRequestById(id, { includeSubmitter = false } = {}) {
  if (includeSubmitter) {
    const result = await pool.query(
      `SELECT ${ADMIN_REQUEST_COLUMNS}, users.name AS submitter_name, users.email AS submitter_email
       FROM maintenance_requests
       JOIN users ON users.id = maintenance_requests.created_by
       WHERE maintenance_requests.id = $1`,
      [id],
    );
    return result.rows[0] ?? null;
  }
  const result = await pool.query(
    `SELECT ${REQUEST_COLUMNS} FROM maintenance_requests WHERE id = $1`,
    [id],
  );
  return result.rows[0] ?? null;
}

export async function createRequest({ title, description, category, location, userId, imagePath = null }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `INSERT INTO maintenance_requests
         (title, description, category, location, created_by, image_path)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${REQUEST_COLUMNS}`,
      [title, description, category, location, userId, imagePath],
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

export async function updateOwnRequest(id, values, userId, imagePath = null) {
  const result = await pool.query(
    `UPDATE maintenance_requests
     SET title = $1, description = $2, category = $3, location = $4,
       image_path = COALESCE($5, image_path), updated_at = NOW()
     WHERE id = $6 AND created_by = $7 AND status = 'pending'
     RETURNING ${REQUEST_COLUMNS}`,
    [values.title, values.description, values.category, values.location, imagePath, id, userId],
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

function feedbackError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

export async function createRequestFeedback({ requestId, userId, rating, comment }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const request = await client.query(
      "SELECT created_by, status FROM maintenance_requests WHERE id = $1 FOR UPDATE",
      [requestId],
    );
    if (!request.rowCount || request.rows[0].created_by !== userId) {
      throw feedbackError("REQUEST_NOT_FOUND", "Request not found");
    }
    if (request.rows[0].status !== "resolved") {
      throw feedbackError("FEEDBACK_REQUEST_NOT_RESOLVED", "Feedback is available only for resolved requests");
    }
    const result = await client.query(
      `INSERT INTO maintenance_request_feedback (request_id, user_id, rating, comment)
       VALUES ($1, $2, $3, $4)
       RETURNING id, request_id, user_id, rating, comment, created_at, updated_at`,
      [requestId, userId, rating, comment],
    );
    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function findAllRequestFeedback() {
  const result = await pool.query(
    `SELECT feedback.id, feedback.request_id, feedback.user_id,
            feedback.rating, feedback.comment, feedback.created_at,
            requests.title AS request_title, requests.location AS request_location,
            users.name AS submitted_by
     FROM maintenance_request_feedback AS feedback
     JOIN maintenance_requests AS requests ON requests.id = feedback.request_id
     JOIN users ON users.id = feedback.user_id
     ORDER BY feedback.created_at DESC, feedback.id DESC`,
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
