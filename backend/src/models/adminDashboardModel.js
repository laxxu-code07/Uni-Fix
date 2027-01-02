import pool from "../config/db.js";

export async function getAdminDashboardData() {
  const [summaryResult, statusResult, monthlyResult, recentResult] = await Promise.all([
    pool.query(`
      SELECT
        COUNT(*)::int AS total_requests,
        COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_review,
        COUNT(*) FILTER (WHERE priority = 'high')::int AS high_priority,
        COUNT(*) FILTER (WHERE priority = 'critical')::int AS critical,
        COUNT(*) FILTER (WHERE status = 'in_progress')::int AS in_progress,
        COUNT(*) FILTER (WHERE status = 'resolved')::int AS resolved
      FROM maintenance_requests
    `),
    pool.query(`
      SELECT status, COUNT(*)::int AS count
      FROM maintenance_requests
      GROUP BY status
    `),
    pool.query(`
      WITH months AS (
        SELECT generate_series(
          date_trunc('month', NOW()) - INTERVAL '5 months',
          date_trunc('month', NOW()),
          INTERVAL '1 month'
        ) AS month_start
      )
      SELECT to_char(months.month_start, 'YYYY-MM') AS month,
             COUNT(requests.id)::int AS count
      FROM months
      LEFT JOIN maintenance_requests AS requests
        ON date_trunc('month', requests.created_at) = months.month_start
      GROUP BY months.month_start
      ORDER BY months.month_start
    `),
    pool.query(`
      SELECT requests.id, requests.title, requests.category, requests.location,
             requests.priority, requests.status, requests.created_at,
             users.name AS submitter_name
      FROM maintenance_requests AS requests
      JOIN users ON users.id = requests.created_by
      ORDER BY requests.created_at DESC, requests.id DESC
      LIMIT 8
    `),
  ]);

  const summary = summaryResult.rows[0];
  const statusCounts = Object.fromEntries(
    ["pending", "in_progress", "resolved"].map((status) => [status, 0]),
  );
  for (const row of statusResult.rows) statusCounts[row.status] = row.count;

  return {
    stats: {
      totalRequests: summary.total_requests,
      pendingReview: summary.pending_review,
      highPriority: summary.high_priority,
      critical: summary.critical,
      inProgress: summary.in_progress,
      resolved: summary.resolved,
    },
    statusCounts,
    monthlyRequests: monthlyResult.rows,
    recentRequests: recentResult.rows,
  };
}

export async function getAdminRequestBreakdown(dimension) {
  const columns = {
    category: "category",
    location: "location",
  };
  const column = columns[dimension];
  if (!column) throw new Error("Unsupported request breakdown dimension");

  const result = await pool.query(
    `SELECT ${column} AS name,
            COUNT(*)::int AS request_count,
            COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_review,
            COUNT(*) FILTER (WHERE status = 'in_progress')::int AS in_progress,
            COUNT(*) FILTER (WHERE status = 'resolved')::int AS resolved,
            COUNT(*) FILTER (WHERE priority = 'high')::int AS high_priority,
            COUNT(*) FILTER (WHERE priority = 'critical')::int AS critical
     FROM maintenance_requests
     GROUP BY ${column}
     ORDER BY request_count DESC, ${column} ASC`,
  );
  return result.rows;
}
