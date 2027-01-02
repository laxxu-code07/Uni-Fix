import "dotenv/config";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import pg from "pg";
import { randomUUID } from "node:crypto";
import { access, readdir, unlink } from "node:fs/promises";
import path from "node:path";

// Run from backend/ while the API is running; all created rows and uploads are removed afterward.
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const base = process.env.TEST_API_URL ?? "http://127.0.0.1:8000";
const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
const password = "IntegrationPass123!";
const uploadDir = path.resolve("uploads/request-images");
const createdUserIds = [];
const imagePaths = new Set();
const profileImagePaths = new Set();
const checks = [];
const check = (name, condition) => { assert.ok(condition, name); checks.push(name); };

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jkV8AAAAASUVORK5CYII=", "base64");
const jpeg = Buffer.from("/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABBQJ//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAGPwJ//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPyF//9oADAMBAAIAAwAAABD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/EH//xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/EH//xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/EH//2Q==", "base64");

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

async function listUploads() {
  try {
    return (await readdir(uploadDir)).sort();
  } catch {
    return [];
  }
}

async function fileExists(filename) {
  try {
    await access(path.join(uploadDir, filename));
    return true;
  } catch {
    return false;
  }
}

async function fetchImage(pathname, cookie) {
  const response = await fetch(`${base}${pathname}`, { headers: cookie ? { Cookie: cookie } : {} });
  return { status: response.status, contentType: response.headers.get("content-type"), body: Buffer.from(await response.arrayBuffer()) };
}

function imageForm(details, blob, filename) {
  const form = new FormData();
  for (const [key, value] of Object.entries(details)) form.set(key, value);
  if (blob) form.append("requestImage", blob, filename);
  return form;
}

async function createUser(name, email, role, uniqueId) {
  const result = await pool.query(
    `INSERT INTO users (name,email,password_hash,role,unique_id,department)
     VALUES ($1,$2,$3,$4,$5,'Campus') RETURNING id`,
    [name, email, await bcrypt.hash(password, 4), role, uniqueId],
  );
  createdUserIds.push(result.rows[0].id);
  return result.rows[0].id;
}

try {
  const passwordHash = await bcrypt.hash(password, 4);
  const inserted = await pool.query(
    `INSERT INTO users (name,email,password_hash,role,unique_id,department)
     VALUES ('Image Test Admin',$1,$2,'admin',$3,'Campus Administration'),
            ('Image Test Owner',$4,$2,'student',$5,'Academic Department'),
            ('Image Test Staff',$6,$2,'staff',$7,'Facilities'),
            ('Image Test Other',$8,$2,'student',$9,'Academic Department')
     RETURNING id,email,role`,
    [
      `img-admin-${suffix}@example.test`, passwordHash, `T${suffix}A`,
      `img-owner-${suffix}@example.test`, `T${suffix}O`,
      `img-staff-${suffix}@example.test`, `T${suffix}S`,
      `img-other-${suffix}@example.test`, `T${suffix}F`,
    ],
  );
  createdUserIds.push(...inserted.rows.map((row) => row.id));
  const adminCookie = await login(inserted.rows.find((row) => row.role === "admin").email);
  const ownerCookie = await login(inserted.rows.find((row) => row.email === `img-owner-${suffix}@example.test`).email);
  const staffCookie = await login(inserted.rows.find((row) => row.role === "staff").email);
  const otherCookie = await login(inserted.rows.find((row) => row.email === `img-other-${suffix}@example.test`).email);

  const initialUploads = new Set(await listUploads());

  const staffCreated = await api("/api/requests", {
    method: "POST",
    cookie: staffCookie,
    body: imageForm(
      { title: "Staff reported leak", description: "Staff can attach evidence to a maintenance request.", category: "Plumbing", location: "Test Campus / F-2" },
      new Blob([png], { type: "image/png" }),
      "staff-leak.png",
    ),
  });
  check("Staff can upload an image with a new request", staffCreated.response.status === 201 && typeof staffCreated.payload.request.image_path === "string" && staffCreated.payload.request.image_path.endsWith(".png"));
  if (staffCreated.payload.request?.image_path) {
    imagePaths.add(staffCreated.payload.request.image_path);
    check("Uploaded request image is stored outside the static profile-pictures directory", staffCreated.payload.request.image_path.endsWith(".png") && await fileExists(staffCreated.payload.request.image_path));
  }

  const staffImage = await fetchImage(`/api/requests/${staffCreated.payload.request.id}/image`, staffCookie);
  check("Staff can view an image on their own request", staffImage.status === 200 && staffImage.contentType === "image/png" && Buffer.compare(staffImage.body, png) === 0);

  const staffDelete = await api(`/api/requests/${staffCreated.payload.request.id}`, { method: "DELETE", cookie: staffCookie });
  check("Staff can delete an own request with its image", staffDelete.response.status === 200);
  if (staffCreated.payload.request?.image_path) {
    imagePaths.delete(staffCreated.payload.request.image_path);
    check("Deleting a request removes its image file", !(await fileExists(staffCreated.payload.request.image_path)));
  }
  const staffImageAfterDelete = await fetchImage(`/api/requests/${staffCreated.payload.request.id}/image`, staffCookie);
  check("Deleted request image is no longer accessible", staffImageAfterDelete.status === 404);

  const ownerCreated = await api("/api/requests", {
    method: "POST",
    cookie: ownerCookie,
    body: imageForm(
      { title: "Leaking ceiling", description: "Water is dripping from the ceiling above the classroom.", category: "Plumbing", location: "Test Campus / S-2" },
      new Blob([png], { type: "image/png" }),
      "ceiling.png",
    ),
  });
  check("Student can upload an image with a new request", ownerCreated.response.status === 201 && typeof ownerCreated.payload.request.image_path === "string" && ownerCreated.payload.request.image_path.endsWith(".png"));
  const ownerRequestId = ownerCreated.payload.request?.id;
  const originalImagePath = ownerCreated.payload.request?.image_path;
  if (originalImagePath) imagePaths.add(originalImagePath);
  check("Uploaded request image is available on disk", originalImagePath ? await fileExists(originalImagePath) : false);

  const ownerImage = await fetchImage(`/api/requests/${ownerRequestId}/image`, ownerCookie);
  check("Owner can download their request image with the original bytes", ownerImage.status === 200 && ownerImage.contentType === "image/png" && Buffer.compare(ownerImage.body, png) === 0);

  const adminImage = await fetchImage(`/api/requests/${ownerRequestId}/image`, adminCookie);
  check("Admin can view a request image", adminImage.status === 200 && adminImage.contentType === "image/png" && Buffer.compare(adminImage.body, png) === 0);

  const otherImage = await fetchImage(`/api/requests/${ownerRequestId}/image`, otherCookie);
  check("Other users cannot view another user's request image", otherImage.status === 404);

  const anonymousImage = await fetchImage(`/api/requests/${ownerRequestId}/image`);
  check("Request images require authentication", anonymousImage.status === 401);

  const staticImage = await fetchImage(`/uploads/request-images/${originalImagePath}`);
  check("Request images are not served through the static uploads directory", staticImage.status === 404);

  const ownerRequestCountBefore = (await api("/api/requests", { cookie: ownerCookie })).payload.length;
  const uploadsBeforeRejections = await listUploads();
  const invalidType = await api("/api/requests", {
    method: "POST",
    cookie: ownerCookie,
    body: imageForm(
      { title: "Not really an image", description: "This payload has a PNG content type but image bytes.", category: "Electrical", location: "Test Campus / S-3" },
      new Blob([Buffer.from("definitely not an image")], { type: "image/png" }),
      "fake.png",
    ),
  });
  check("Backend rejects uploads whose contents do not match the declared image type", invalidType.response.status === 400);
  check("Rejected upload creates no request", (await api("/api/requests", { cookie: ownerCookie })).payload.length === ownerRequestCountBefore);
  check("Rejected upload leaves no orphan image file", JSON.stringify(await listUploads()) === JSON.stringify(uploadsBeforeRejections));

  const oversized = Buffer.alloc(5 * 1024 * 1024 + 1024, 0);
  oversized.set(png.subarray(0, 8), 0);
  const oversizedResponse = await api("/api/requests", {
    method: "POST",
    cookie: ownerCookie,
    body: imageForm(
      { title: "Oversized image", description: "This image is larger than the five megabyte limit.", category: "Electrical", location: "Test Campus / S-4" },
      new Blob([oversized], { type: "image/png" }),
      "huge.png",
    ),
  });
  check("Backend rejects request images larger than 5 MB", oversizedResponse.response.status === 400);
  check("Oversized upload creates no request", (await api("/api/requests", { cookie: ownerCookie })).payload.length === ownerRequestCountBefore);
  check("Oversized upload leaves no orphan image file", JSON.stringify(await listUploads()) === JSON.stringify(uploadsBeforeRejections));

  const updated = await api(`/api/requests/${ownerRequestId}`, {
    method: "PATCH",
    cookie: ownerCookie,
    body: imageForm(
      { title: "Leaking ceiling (updated)", description: "The leak has been confirmed and is awaiting repair.", category: "Plumbing", location: "Test Campus / S-2" },
      new Blob([jpeg], { type: "image/jpeg" }),
      "ceiling.jpg",
    ),
  });
  const replacementImagePath = updated.payload.request?.image_path;
  check("Owner can replace a request image by uploading a new one", updated.response.status === 200 && typeof replacementImagePath === "string" && replacementImagePath !== originalImagePath && replacementImagePath.endsWith(".jpg"));
  if (replacementImagePath) imagePaths.add(replacementImagePath);
  check("Replacing a request image removes the previous file", originalImagePath ? !(await fileExists(originalImagePath)) : false);
  const replacement = await fetchImage(`/api/requests/${ownerRequestId}/image`, ownerCookie);
  check("The replacement image is the one served", replacement.status === 200 && replacement.contentType === "image/jpeg" && Buffer.compare(replacement.body, jpeg) === 0);

  const withoutNewImage = await api(`/api/requests/${ownerRequestId}`, { method: "PATCH", cookie: ownerCookie, body: { title: "Leaking ceiling (still updated)", description: "Details updated without changing the image.", category: "Plumbing", location: "Test Campus / S-2" } });
  check("Updating a request without an image preserves the current image", withoutNewImage.response.status === 200 && withoutNewImage.payload.request.image_path === replacementImagePath);

  const uploadsBeforeAdminImage = await listUploads();
  const adminWithImage = await api(`/api/requests/${ownerRequestId}`, {
    method: "PATCH",
    cookie: adminCookie,
    body: imageForm({ title: "Admin should not attach an image" }, new Blob([jpeg], { type: "image/jpeg" }), "admin-image.jpg"),
  });
  check("Admins cannot attach request images", adminWithImage.response.status === 403);
  const adminImageAfter = await api(`/api/requests/${ownerRequestId}`, { cookie: ownerCookie });
  check("Rejected admin image upload does not replace the image", adminImageAfter.payload.image_path === replacementImagePath);
  check("Rejected admin image upload leaves no orphan file", JSON.stringify(await listUploads()) === JSON.stringify(uploadsBeforeAdminImage));

  const uploadsBeforeOtherImage = await listUploads();
  const otherWithImage = await api(`/api/requests/${ownerRequestId}`, {
    method: "PATCH",
    cookie: otherCookie,
    body: imageForm({ title: "Someone else tried to edit this" }, new Blob([jpeg], { type: "image/jpeg" }), "other-image.jpg"),
  });
  check("Users cannot replace another user's request image", otherWithImage.response.status === 404);
  const otherImageAfter = await api(`/api/requests/${ownerRequestId}`, { cookie: ownerCookie });
  check("Rejected foreign image upload leaves the request image unchanged", otherImageAfter.payload.image_path === replacementImagePath);
  check("Rejected foreign image upload leaves no orphan file", JSON.stringify(await listUploads()) === JSON.stringify(uploadsBeforeOtherImage));

  const resolved = await api(`/api/requests/${ownerRequestId}`, { method: "PATCH", cookie: adminCookie, body: { status: "resolved" } });
  check("Admin can resolve a request", resolved.response.status === 200 && resolved.payload.request.status === "resolved");

  const uploadsBeforeLateImage = await listUploads();
  const lateImage = await api(`/api/requests/${ownerRequestId}`, {
    method: "PATCH",
    cookie: ownerCookie,
    body: imageForm({ title: "Too late to change" }, new Blob([jpeg], { type: "image/jpeg" }), "late.jpg"),
  });
  check("Owners cannot edit a resolved request with a new image", lateImage.response.status === 403);
  const lateImageAfter = await api(`/api/requests/${ownerRequestId}`, { cookie: adminCookie });
  check("Rejected late image upload leaves the request image unchanged", lateImageAfter.payload.image_path === replacementImagePath);
  check("Rejected late image upload leaves no orphan file", JSON.stringify(await listUploads()) === JSON.stringify(uploadsBeforeLateImage));

  const adminDeleted = await api(`/api/requests/${ownerRequestId}`, { method: "DELETE", cookie: adminCookie });
  check("Admins can delete any request and its image", adminDeleted.response.status === 200);
  if (replacementImagePath) imagePaths.delete(replacementImagePath);
  check("Deleting a request removes the current image file", replacementImagePath ? !(await fileExists(replacementImagePath)) : false);
  const deletedImage = await fetchImage(`/api/requests/${ownerRequestId}/image`, adminCookie);
  check("Deleted request image is no longer accessible", deletedImage.status === 404);

  const generated = await api("/api/users/ids", { method: "POST", cookie: adminCookie });
  const profileForm = new FormData();
  profileForm.set("name", "Profile Picture Test Student");
  profileForm.set("email", `img-profile-${suffix}@example.test`);
  profileForm.set("password", password);
  profileForm.set("role", "student");
  profileForm.set("uniqueId", generated.payload.unique_id);
  profileForm.set("department", "Academic Department");
  profileForm.append("profilePicture", new Blob([png], { type: "image/png" }), "avatar.png");
  const registered = await api("/api/auth/register", { method: "POST", body: profileForm });
  const profileUrl = registered.payload.user?.profile_picture_url;
  check("Profile picture uploads still work during registration", registered.response.status === 201 && typeof profileUrl === "string" && profileUrl.endsWith(".png"));
  if (profileUrl) {
    profileImagePaths.add(profileUrl);
    createdUserIds.push(registered.payload.user.id);
    const profileResponse = await fetch(`${base}${profileUrl}`);
    check("Profile pictures remain served from the profile-pictures static path", profileResponse.status === 200 && profileResponse.headers.get("content-type")?.includes("image/png") && Buffer.compare(Buffer.from(await profileResponse.arrayBuffer()), png) === 0);
  }

  const leftovers = (await listUploads()).filter((name) => !initialUploads.has(name));
  assert.equal(leftovers.length, 0, `request images were not cleaned up: ${leftovers.join(", ")}`);
  console.log(`PASS ${checks.length} image integration assertions:\n- ${checks.join("\n- ")}`);
} finally {
  for (const imagePath of imagePaths) {
    try { await unlink(path.join(uploadDir, imagePath)); } catch { /* upload cleanup is best effort */ }
  }
  for (const profileUrl of profileImagePaths) {
    try { await unlink(path.resolve("uploads", `.${profileUrl.replace(/^\/uploads/, "")}`)); } catch { /* upload cleanup is best effort */ }
  }
  if (createdUserIds.length) {
    await pool.query("DELETE FROM generated_user_ids WHERE created_by = ANY($1) OR used_by = ANY($1)", [createdUserIds]);
    await pool.query("DELETE FROM users WHERE id = ANY($1)", [createdUserIds]);
  }
  const leftovers = await pool.query("SELECT COUNT(*)::int AS count FROM users WHERE email LIKE $1", [`%img-%-${suffix}@example.test`]);
  assert.equal(leftovers.rows[0].count, 0, "integration fixture accounts are cleaned up");
  await pool.end();
}