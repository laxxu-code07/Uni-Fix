async function requestAuth(path, { method = "GET", body } = {}) {
  const isFormData = body instanceof FormData;
  let response;
  try {
    response = await fetch(`/api/auth${path}`, {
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

export function registerAccount(details) {
  return requestAuth("/register", { method: "POST", body: details });
}

export function loginAccount(credentials) {
  return requestAuth("/login", { method: "POST", body: credentials });
}

export function getCurrentUser() {
  return requestAuth("/me");
}

export function logoutAccount() {
  return requestAuth("/logout", { method: "POST" });
}
