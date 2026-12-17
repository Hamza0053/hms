import { api, clearCsrfToken, setCsrfToken } from "./api.js";

const USER_CACHE_KEY = "hms_user_cache";

export function getCachedUser() {
  try {
    const raw = sessionStorage.getItem(USER_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setCachedUser(user) {
  try {
    if (user) {
      sessionStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    } else {
      sessionStorage.removeItem(USER_CACHE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function getCurrentUser() {
  try {
    const data = await api.get("/api/auth/me", { allowUnauthorized: true });
    if (data?.csrfToken) {
      setCsrfToken(data.csrfToken);
    }
    setCachedUser(data?.user || null);
    return data?.user || null;
  } catch {
    setCachedUser(null);
    return null;
  }
}

export async function requireAuth(allowedRoles) {
  const user = await getCurrentUser();
  if (!user) {
    window.location.href = "/pages/auth/login.html";
    return null;
  }

  if (Array.isArray(allowedRoles) && !allowedRoles.includes(user.role)) {
    window.location.href = "/pages/dashboard/index.html";
    return null;
  }

  return user;
}

export async function redirectIfAuthenticated() {
  const user = await getCurrentUser();
  if (user) {
    window.location.href = "/pages/dashboard/index.html";
  }
}

export async function logout() {
  try {
    await api.post("/api/auth/logout", {});
  } finally {
    clearCsrfToken();
    setCachedUser(null);
    window.location.href = "/pages/auth/login.html";
  }
}
