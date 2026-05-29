/** In dev, use same origin so Vite can proxy `/api` to the local Express server (see vite.config.ts). */
const fromEnv = import.meta.env.VITE_API_BASE_URL as string | undefined;
export const API_BASE =
  fromEnv != null && fromEnv !== ""
    ? fromEnv
    : import.meta.env.DEV
      ? ""
      : "http://localhost:3001";

type ApiOptions = RequestInit & { token?: string | null };

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (options.token) headers.set("Authorization", `Bearer ${options.token}`);

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }
  return data;
}

export const getOrganizerToken = () => localStorage.getItem("astrovotes_organizer_token");
export const setOrganizerToken = (token: string) => localStorage.setItem("astrovotes_organizer_token", token);
export const getAdminToken = () => localStorage.getItem("astrovotes_admin_token");
export const setAdminToken = (token: string) => localStorage.setItem("astrovotes_admin_token", token);
export const clearAdminToken = () => localStorage.removeItem("astrovotes_admin_token");

export const formatGhs = (value: number | string) => `GHS ${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
