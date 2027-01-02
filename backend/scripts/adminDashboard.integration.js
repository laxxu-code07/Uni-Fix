import "dotenv/config";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import pg from "pg";
import { randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import path from "node:path";

// Run from backend/ while the API is running; all created rows and uploads are removed afterward.
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const base = process.env.TEST_API_URL ?? "http://127.0.0.1:8000";
const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
const password = "IntegrationPass123!";
const emails = [`dash-admin-${suffix}@example.test`, `dash-student-${suffix}@example.test`, `dash-staff-${suffix}@example.test`, `dash-admin2-${suffix}@example.test`];
const createdUserIds = [];
const createdRequestIds = [];
const uploadedPaths = [];
const checks = [];
const check = (name, condition) => { assert.ok(condition, name); checks.push(name); };

async function api(pathname, { method = "GET", body, cookie } = {}) {
  const response = await fetch(`${base}${pathname}`, {
    method,
    headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body instanceof FormData ? {} : body ? { "Content-Type": "application/json" } : {}) },
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  return { response, payload: await response.json().catch(() => ({})) };
}

async function login(email) {
  const { response, payload } = await api("/api/auth/login", { method: "POST", body: { email, password } });
  assert.equal(response.status, 200, `login returned ${response.status}: ${payload.message}`);
  const cookies = response.headers.getSetCookie?.() ?? [];
  assert.ok(cookies.length, "login sets session cookie");
  return cookies.map((cookie) => cookie.split(";")[0]).join("; ");
}

function registrationForm(name, email, uniqueId) {
  const form = new FormData();
  form.set("name", name);
  form.set("email", email);
  form.set("password", password);
  form.set("role", "student");
  form.set("uniqueId", uniqueId);
  form.set("department", "Academic Department");
  form.set("profilePicture", new Blob([Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jkV8AAAAASUVORK5CYII=", "base64")], { type: "image/png" }), "test.png");
  return form;
}

try {
  const passwordHash = await bcrypt.hash(password, 4);
  const inserted = await pool.query(
    `INSERT INTO users (name,email,password_hash,role,unique_id,department)
     VALUES ('Dashboard Test Admin',$1,$4,'admin',$5,'Campus Administration'),
            ('Dashboard Test Student',$2,$4,'student',$6,'Academic Department'),
            ('Dashboard Test Staff',$3,$4,'staff',$7,'Facilities')
     RETURNING id,email`,
    [...emails.slice(0, 3), passwordHash, `T${suffix}A`, `T${suffix}S`, `T${suffix}F`],
  );
  createdUserIds.push(...inserted.rows.map((row) => row.id));
  const [adminUser, studentUser, staffUser] = inserted.rows;

  const unauthAnalytics = await api("/api/requests/admin/dashboard");
  const unauthDirectory = await api("/api/requests/admin/directory?by=category");
  const unauthHistory = await api("/api/requests/history");
  const unauthFeedback = await api("/api/requests/feedback");
  const unauthGenerate = await api("/api/users/ids", { method: "POST" });
  check("Unauthenticated analytics, directories, history, feedback, and ID generation return 401", unauthAnalytics.response.status === 401 && unauthDirectory.response.status === 401 && unauthHistory.response.status === 401 && unauthFeedback.response.status === 401 && unauthGenerate.response.status === 401);

  const adminCookie = await login(emails[0]);
  const studentCookie = await login(emails[1]);
  const staffCookie = await login(emails[2]);

  const bootstrapAttempt = await api("/api/auth/register", { method: "POST", body: { name: "Unauthorized Admin", email: emails[3], password, role: "admin" } });
  const studentAdminCreation = await api("/api/auth/register", { method: "POST", cookie: studentCookie, body: { name: "Student Created Admin", email: `student-admin-${suffix}@example.test`, password, role: "admin" } });
  check("Public and non-admin admin creation is blocked after bootstrap", bootstrapAttempt.response.status === 403 && studentAdminCreation.response.status === 403);
  const studentAnalytics = await api("/api/requests/admin/dashboard", { cookie: studentCookie });
  const studentDirectory = await api("/api/requests/admin/directory?by=location", { cookie: studentCookie });
  const staffGenerate = await api("/api/users/ids", { method: "POST", cookie: staffCookie });
  const studentUsers = await api("/api/users", { cookie: studentCookie });
  check("Student/Staff cannot use admin analytics, directories, user list, or ID generation", studentAnalytics.response.status === 403 && studentDirectory.response.status === 403 && staffGenerate.response.status === 403 && studentUsers.response.status === 403);

  const insertedRequests = await pool.query(
    `INSERT INTO maintenance_requests (title,description,category,location,status,created_by)
     VALUES ('Integration student request','Created by isolated dashboard test','Electrical','Test Campus / S-1','pending',$1),
            ('Integration staff request','Created by isolated dashboard test','Plumbing','Test Campus / F-1','in_progress',$2),
            ('Integration resolved request','Created by isolated dashboard test','Furniture','Test Campus / A-1','resolved',$3)
     RETURNING id,created_by,priority`,
    [studentUser.id, staffUser.id, adminUser.id],
  );
  createdRequestIds.push(...insertedRequests.rows.map((row) => row.id));
  check("New requests default to normal priority", insertedRequests.rows.every((row) => row.priority === "normal"));
  await pool.query(
    `INSERT INTO maintenance_request_status_history (request_id, from_status, to_status, event_type, changed_by)
     SELECT id, NULL, status, 'snapshot', created_by FROM maintenance_requests WHERE id = ANY($1)`,
    [createdRequestIds],
  );

  const studentRequests = await api("/api/requests", { cookie: studentCookie });
  const staffRequests = await api("/api/requests", { cookie: staffCookie });
  const adminRequests = await api("/api/requests", { cookie: adminCookie });
  check("Student/Staff request lists are owner-scoped", studentRequests.response.status === 200 && studentRequests.payload.some((r) => r.id === createdRequestIds[0]) && !studentRequests.payload.some((r) => createdRequestIds.slice(1).includes(r.id)) && staffRequests.response.status === 200 && staffRequests.payload.some((r) => r.id === createdRequestIds[1]) && !staffRequests.payload.some((r) => [createdRequestIds[0], createdRequestIds[2]].includes(r.id)));
  const adminRequestDetails = await api(`/api/requests/${createdRequestIds[0]}`, { cookie: adminCookie });
  const studentRequestDetails = await api(`/api/requests/${createdRequestIds[0]}`, { cookie: studentCookie });
  check("Admin can list requests from all test users and see reporter identity", adminRequests.response.status === 200 && createdRequestIds.every((id) => adminRequests.payload.some((r) => r.id === id && typeof r.submitter_name === "string" && typeof r.submitter_email === "string")) && adminRequestDetails.payload.submitter_name === "Dashboard Test Student" && adminRequestDetails.payload.submitter_email === studentUser.email);
  check("Student request details do not expose reporter contact fields", studentRequestDetails.response.status === 200 && !Object.hasOwn(studentRequestDetails.payload, "submitter_email"));
  const categoryDirectory = await api("/api/requests/admin/directory?by=category", { cookie: adminCookie });
  const locationDirectory = await api("/api/requests/admin/directory?by=location", { cookie: adminCookie });
  const invalidDirectory = await api("/api/requests/admin/directory?by=title", { cookie: adminCookie });
  const expectedCategories = await pool.query("SELECT category AS name, COUNT(*)::int AS request_count FROM maintenance_requests GROUP BY category");
  const expectedLocations = await pool.query("SELECT location AS name, COUNT(*)::int AS request_count FROM maintenance_requests GROUP BY location");
  check("Admin category/location directories match database values and counts", categoryDirectory.response.status === 200 && locationDirectory.response.status === 200 && invalidDirectory.response.status === 400 && expectedCategories.rows.every((row) => categoryDirectory.payload.items.some((item) => item.name === row.name && item.request_count === row.request_count)) && expectedLocations.rows.every((row) => locationDirectory.payload.items.some((item) => item.name === row.name && item.request_count === row.request_count)));

  const createdViaApi = await api("/api/requests", { method: "POST", cookie: studentCookie, body: { title: "History API test request", description: "Created to verify request status history", category: "Electrical", location: "Test Campus / History" } });
  check("Request creation writes its initial status event", createdViaApi.response.status === 201);
  if (createdViaApi.payload.request?.id) createdRequestIds.push(createdViaApi.payload.request.id);

  const studentPriorityChange = await api(`/api/requests/${createdRequestIds[0]}`, { method: "PATCH", cookie: studentCookie, body: { priority: "critical" } });
  const staffPriorityChange = await api(`/api/requests/${createdRequestIds[1]}`, { method: "PATCH", cookie: staffCookie, body: { priority: "high" } });
  const studentPriorityCreate = await api("/api/requests", { method: "POST", cookie: studentCookie, body: { title: "Unauthorized priority", description: "A user cannot set this priority", category: "Safety", location: "Test room", priority: "critical" } });
  const invalidPriority = await api(`/api/requests/${createdRequestIds[0]}`, { method: "PATCH", cookie: adminCookie, body: { priority: "urgent" } });
  const setPriorities = await Promise.all([
    api(`/api/requests/${createdRequestIds[0]}`, { method: "PATCH", cookie: adminCookie, body: { priority: "critical" } }),
    api(`/api/requests/${createdRequestIds[1]}`, { method: "PATCH", cookie: adminCookie, body: { priority: "high" } }),
  ]);
  check("Only admins can set supported priorities", studentPriorityChange.response.status === 403 && staffPriorityChange.response.status === 403 && studentPriorityCreate.response.status === 403 && invalidPriority.response.status === 400 && setPriorities.every(({ response, payload }) => response.status === 200 && ["high", "critical"].includes(payload.request.priority)));

  const historyStatusUpdate = await api(`/api/requests/${createdViaApi.payload.request.id}`, { method: "PATCH", cookie: adminCookie, body: { status: "in_progress" } });
  const studentHistory = await api("/api/requests/history", { cookie: studentCookie });
  const staffHistory = await api("/api/requests/history", { cookie: staffCookie });
  const adminHistory = await api("/api/requests/history", { cookie: adminCookie });
  check("Request status history preserves creation and timestamped admin changes", historyStatusUpdate.response.status === 200 && studentHistory.response.status === 200 && studentHistory.payload.history.some((item) => item.request_id === createdViaApi.payload.request.id && item.event_type === "created") && studentHistory.payload.history.some((item) => item.request_id === createdViaApi.payload.request.id && item.from_status === "pending" && item.to_status === "in_progress" && item.event_type === "changed" && item.changed_by_name === "Dashboard Test Admin" && item.changed_at));
  check("Student and Staff history stays owner-scoped; admins see all owners", staffHistory.response.status === 200 && staffHistory.payload.history.every((item) => item.request_id === createdRequestIds[1]) && adminHistory.response.status === 200 && createdRequestIds.every((id) => adminHistory.payload.history.some((item) => item.request_id === id)));

  const unresolvedFeedback = await api(`/api/requests/${createdRequestIds[0]}/feedback`, { method: "POST", cookie: studentCookie, body: { rating: 5, comment: "Too early" } });
  const otherUsersFeedback = await api(`/api/requests/${createdRequestIds[2]}/feedback`, { method: "POST", cookie: studentCookie, body: { rating: 5 } });
  const adminFeedbackAttempt = await api(`/api/requests/${createdRequestIds[2]}/feedback`, { method: "POST", cookie: adminCookie, body: { rating: 5 } });
  const reviewUnauthorized = await api("/api/requests/feedback", { cookie: studentCookie });
  check("Feedback is limited to resolved owned requests from normal users", unresolvedFeedback.response.status === 409 && otherUsersFeedback.response.status === 404 && adminFeedbackAttempt.response.status === 403 && reviewUnauthorized.response.status === 403);
  const resolveForFeedback = await api(`/api/requests/${createdViaApi.payload.request.id}`, { method: "PATCH", cookie: adminCookie, body: { status: "resolved" } });
  const feedbackSubmitted = await api(`/api/requests/${createdViaApi.payload.request.id}/feedback`, { method: "POST", cookie: studentCookie, body: { rating: 5, comment: "The issue was fixed promptly." } });
  const duplicateFeedback = await api(`/api/requests/${createdViaApi.payload.request.id}/feedback`, { method: "POST", cookie: studentCookie, body: { rating: 4, comment: "Second response" } });
  const feedbackRequestList = await api("/api/requests", { cookie: studentCookie });
  const reviewedFeedback = await api("/api/requests/feedback", { cookie: adminCookie });
  check("Resolved request feedback is stored once and visible to its owner and admins", resolveForFeedback.response.status === 200 && feedbackSubmitted.response.status === 201 && feedbackSubmitted.payload.feedback.rating === 5 && duplicateFeedback.response.status === 409 && feedbackRequestList.payload.find((item) => item.id === createdViaApi.payload.request.id)?.feedback?.rating === 5 && reviewedFeedback.response.status === 200 && reviewedFeedback.payload.feedback.some((item) => item.request_id === createdViaApi.payload.request.id && item.submitted_by === "Dashboard Test Student"));

  const generated = await api("/api/users/ids", { method: "POST", cookie: adminCookie });
  check("Admin can issue an eight-digit ID with a future expiry", generated.response.status === 201 && /^\d{8}$/.test(generated.payload.unique_id) && new Date(generated.payload.expires_at).getTime() > Date.now());
  const registered = await api("/api/auth/register", { method: "POST", body: registrationForm("Generated ID Student", `issued-student-${suffix}@example.test`, generated.payload.unique_id) });
  check("Issued ID registers a Student account", registered.response.status === 201 && registered.payload.user.unique_id === generated.payload.unique_id && registered.payload.user.role === "student");
  createdUserIds.push(registered.payload.user.id);
  if (registered.payload.user.profile_picture_url) uploadedPaths.push(registered.payload.user.profile_picture_url);
  const replay = await api("/api/auth/register", { method: "POST", body: registrationForm("Replay Student", `replay-${suffix}@example.test`, generated.payload.unique_id) });
  check("Issued registration ID cannot be reused", replay.response.status === 403);
  const expiringId = await api("/api/users/ids", { method: "POST", cookie: adminCookie });
  await pool.query("UPDATE generated_user_ids SET expires_at = NOW() - INTERVAL '1 second' WHERE unique_id = $1", [expiringId.payload.unique_id]);
  const expiredIdRegistration = await api("/api/auth/register", { method: "POST", body: registrationForm("Expired ID Student", `expired-student-${suffix}@example.test`, expiringId.payload.unique_id) });
  const unknownIdRegistration = await api("/api/auth/register", { method: "POST", body: registrationForm("Unknown ID Student", `unknown-student-${suffix}@example.test`, `UNKNOWN-${suffix}`) });
  check("Expired and unissued registration IDs are rejected", expiredIdRegistration.response.status === 403 && unknownIdRegistration.response.status === 403);

  const secondAdminForm = new FormData();
  secondAdminForm.set("name", "Admin Created Account");
  secondAdminForm.set("email", emails[3]);
  secondAdminForm.set("password", password);
  secondAdminForm.set("role", "admin");
  const secondAdmin = await api("/api/auth/register", { method: "POST", cookie: adminCookie, body: secondAdminForm });
  check("Authenticated admin can create another admin with server-assigned unique ID", secondAdmin.response.status === 201 && /^\d{8}$/.test(secondAdmin.payload.user.unique_id));
  if (secondAdmin.payload.user?.id) {
    createdUserIds.push(secondAdmin.payload.user.id);
    const secondAdminCookie = await login(emails[3]);
    const demoted = await api(`/api/users/${secondAdmin.payload.user.id}`, { method: "PATCH", cookie: adminCookie, body: { role: "student" } });
    const promoted = await api(`/api/users/${secondAdmin.payload.user.id}`, { method: "PATCH", cookie: adminCookie, body: { role: "admin" } });
    check("Admin role mutations remain available when another admin exists", demoted.response.status === 200 && demoted.payload.user.role === "student" && promoted.response.status === 200 && promoted.payload.user.role === "admin");
    const secondAdminId = await api("/api/users/ids", { method: "POST", cookie: secondAdminCookie });
    const deleteSecondAdmin = await api(`/api/users/${secondAdmin.payload.user.id}`, { method: "DELETE", cookie: adminCookie });
    const deletedAdminId = await pool.query("SELECT COUNT(*)::int AS count FROM generated_user_ids WHERE unique_id = $1", [secondAdminId.payload.unique_id]);
    check("Admin user deletion cascades its unused generated IDs", secondAdminId.response.status === 201 && deleteSecondAdmin.response.status === 200 && deletedAdminId.rows[0].count === 0);
  }

  const [summary, statuses, months] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int total, COUNT(*) FILTER (WHERE status='pending')::int pending, COUNT(*) FILTER (WHERE priority='high')::int high, COUNT(*) FILTER (WHERE priority='critical')::int critical, COUNT(*) FILTER (WHERE status='in_progress')::int in_progress, COUNT(*) FILTER (WHERE status='resolved')::int resolved FROM maintenance_requests`),
    pool.query(`SELECT status, COUNT(*)::int count FROM maintenance_requests GROUP BY status`),
    pool.query(`SELECT to_char(date_trunc('month',created_at),'YYYY-MM') AS month_label, COUNT(*)::int AS count FROM maintenance_requests WHERE created_at >= date_trunc('month',NOW()) - INTERVAL '5 months' GROUP BY 1 ORDER BY 1`),
  ]);
  const dashboard = await api("/api/requests/admin/dashboard", { cookie: adminCookie });
  const expected = summary.rows[0];
  check("Dashboard summary matches live PostgreSQL aggregates", dashboard.response.status === 200 && dashboard.payload.stats.totalRequests === expected.total && dashboard.payload.stats.pendingReview === expected.pending && dashboard.payload.stats.highPriority === expected.high && dashboard.payload.stats.critical === expected.critical && dashboard.payload.stats.inProgress === expected.in_progress && dashboard.payload.stats.resolved === expected.resolved);
  const statusMap = Object.fromEntries(statuses.rows.map((row) => [row.status, row.count]));
  check("Status analytics match PostgreSQL group totals", Object.entries(statusMap).every(([status, count]) => dashboard.payload.statusCounts[status] === count));
  check("Monthly analytics match PostgreSQL monthly aggregation", months.rows.every((row) => dashboard.payload.monthlyRequests.some((item) => item.month === row.month_label && item.count === row.count)));
  check("Recent requests contain submitter names and priorities", dashboard.payload.recentRequests.some((row) => createdRequestIds.includes(row.id) && typeof row.submitter_name === "string" && row.submitter_name.length > 0 && ["normal", "high", "critical"].includes(row.priority)));

  const adminUsers = await api("/api/users", { cookie: adminCookie });
  check("Admin retains existing user-management access", adminUsers.response.status === 200 && Array.isArray(adminUsers.payload.users));
  const userInfoUpdate = await api(`/api/users/${studentUser.id}`, { method: "PATCH", cookie: adminCookie, body: { name: "Dashboard Test Student Updated", phone: "555-0101", department: "Student Services" } });
  const staffUserUpdate = await api(`/api/users/${studentUser.id}`, { method: "PATCH", cookie: staffCookie, body: { name: "Unauthorized Change" } });
  check("Admin can update user details while Staff cannot update another account", userInfoUpdate.response.status === 200 && userInfoUpdate.payload.user.name === "Dashboard Test Student Updated" && userInfoUpdate.payload.user.phone === "555-0101" && userInfoUpdate.payload.user.department === "Student Services" && staffUserUpdate.response.status === 403);
  console.log(`PASS ${checks.length} integration assertions:\n- ${checks.join("\n- ")}`);
} finally {
  if (createdUserIds.length) {
    await pool.query("DELETE FROM generated_user_ids WHERE created_by = ANY($1) OR used_by = ANY($1)", [createdUserIds]);
    await pool.query("DELETE FROM users WHERE id = ANY($1)", [createdUserIds]);
  }
  for (const profilePath of uploadedPaths) {
    try { await unlink(path.resolve("uploads", `.${profilePath.replace(/^\/uploads/, "")}`)); } catch { /* upload cleanup is best effort */ }
  }
  const leftovers = await pool.query("SELECT COUNT(*)::int AS count FROM users WHERE email LIKE $1", [`%${suffix}@example.test`]);
  assert.equal(leftovers.rows[0].count, 0, "integration fixture accounts are cleaned up");
  await pool.end();
}
