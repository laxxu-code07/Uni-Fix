async function request(path = "", { method = "GET", body } = {}) {
  const isFormData = body instanceof FormData;
  let response;
  try {
    response = await fetch(`/api/requests${path}`, {
      method,
      credentials: "include",
      headers: body && !isFormData ? { "Content-Type": "application/json" } : undefined,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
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

function requestBody(details, image) {
  if (!image) return details;
  const body = new FormData();
  for (const [key, value] of Object.entries(details)) body.append(key, value);
  body.append("requestImage", image);
  return body;
}

export function createRequest(details, image = null) {
  return request("", { method: "POST", body: requestBody(details, image) });
}

export function updateRequest(id, details, image = null) {
  return request(`/${id}`, { method: "PATCH", body: requestBody(details, image) });
}

export function deleteRequest(id) {
  return request(`/${id}`, { method: "DELETE" });
}
