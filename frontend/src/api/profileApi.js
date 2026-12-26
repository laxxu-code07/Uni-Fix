async function requestProfile(path = "", { method = "GET", body } = {}) {
  let response;
  try {
    response = await fetch(`/api/users${path}`, {
      method,
      credentials: "include",
      headers: body && !(body instanceof FormData) ? { "Content-Type": "application/json" } : undefined,
      body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new Error("Could not reach the Uni-Fix API. Make sure the backend is running.");
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || `Request failed (${response.status})`);
  return result;
}

export function updateProfile(details) {
  return requestProfile("/me", { method: "PATCH", body: details });
}
