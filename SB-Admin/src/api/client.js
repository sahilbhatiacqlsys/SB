export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export async function apiFetch(path, options = {}) {
  const token = typeof localStorage !== "undefined" ? localStorage.getItem("sb_admin_token") : null;
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== "/auth/admin/login") {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem("sb_admin_token");
      localStorage.removeItem("sb_admin_auth");
    }
    throw new Error("Session expired. Please log out and sign in again to refresh your Admin session.");
  }
  if (!res.ok) {
    throw new Error(data.error || data.message || `API error ${res.status}`);
  }
  return data;
}
