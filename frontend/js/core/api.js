let cachedCsrfToken = null;

async function fetchCsrfToken() {
  if (cachedCsrfToken) return cachedCsrfToken;
  try {
    const res = await fetch("/api/auth/csrf", {
      method: "GET",
      credentials: "include",
    });
    if (res.ok) {
      const data = await res.json();
      cachedCsrfToken = data.csrfToken || null;
    }
  } catch {
    // Ignore if CSRF endpoint is not yet mounted during early foundation phase
  }
  return cachedCsrfToken;
}

export function setCsrfToken(token) {
  cachedCsrfToken = token || null;
}

export function clearCsrfToken() {
  cachedCsrfToken = null;
}

async function request(method, url, body, options = {}) {
  const headers = {
    Accept: "application/json",
    ...(options.headers || {}),
  };

  if (body !== undefined && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const isMutating = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
  if (isMutating && !options.skipCsrf) {
    const csrfToken = await fetchCsrfToken();
    if (csrfToken) {
      headers["X-CSRF-Token"] = csrfToken;
    }
  }

  const res = await fetch(url, {
    method,
    credentials: "include",
    headers,
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
          ? body
          : JSON.stringify(body),
  });

  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await res.json().catch(() => ({}))
    : null;

  if (res.status === 401 && !options.allowUnauthorized) {
    clearCsrfToken();
    window.location.href = "/pages/auth/login.html";
    throw new Error(data?.error || "Session expired. Please sign in again.");
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  get: (url, options) => request("GET", url, undefined, options),
  post: (url, body, options) => request("POST", url, body, options),
  put: (url, body, options) => request("PUT", url, body, options),
  patch: (url, body, options) => request("PATCH", url, body, options),
  del: (url, options) => request("DELETE", url, undefined, options),
};
