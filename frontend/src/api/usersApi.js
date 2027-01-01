async function requestUsers(path = "", { method = "GET", body } = {}) {
  let response;
  try {
    response = await fetch(`/api/users${path}`, {
      method,
      credentials: "include",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Could not reach the Uni-Fix API. Make sure the backend is running.");
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || `Request failed (${response.status})`);
  return result;
}

export function getUsers() { return requestUsers(); }
export function generateRegistrationId() { return requestUsers("/ids", { method: "POST" }); }
export function updateUser(id, values) { return requestUsers(`/${id}`, { method: "PATCH", body: values }); }
export function deleteUser(id) { return requestUsers(`/${id}`, { method: "DELETE" }); }
