async function request(path = "", { method = "GET", body } = {}) {
  let response;
  try {
    response = await fetch(`/api/requests${path}`, {
      method,
      credentials: "include",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Could not reach the Uni-Fix API. Make sure the backend is running.");
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.message || `Request failed (${response.status})`);
  }
  return result;
}

export function getRequests() {
  return request();
}

export function getAdminDashboard() {
  return request("/admin/dashboard");
}

export function getAdminRequestDirectory(dimension) {
  return request(`/admin/directory?by=${encodeURIComponent(dimension)}`);
}

export function getRequestHistory() {
  return request("/history");
}

export function submitRequestFeedback(id, values) {
  return request(`/${id}/feedback`, { method: "POST", body: values });
}

export function getRequestFeedback() {
  return request("/feedback");
}

export function createRequest(details) {
  return request("", { method: "POST", body: details });
}

export function updateRequest(id, details) {
  return request(`/${id}`, { method: "PATCH", body: details });
}

export function deleteRequest(id) {
  return request(`/${id}`, { method: "DELETE" });
}
