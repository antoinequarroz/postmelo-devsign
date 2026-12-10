"use client";

/** Talks to DevSign's own API. Throws an Error with the server's message (in French) when it refuses. */
export async function api<T>(url: string, init: { method?: string; json?: unknown; body?: BodyInit; headers?: Record<string, string> } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: init.method ?? (init.json !== undefined || init.body ? "POST" : "GET"),
      headers: init.json !== undefined ? { "Content-Type": "application/json", ...init.headers } : init.headers,
      body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
    });
  } catch {
    throw new ApiError(0, "Le serveur ne répond pas. Vérifie ta connexion.");
  }
  if (res.status === 401) location.href = `/login?next=${encodeURIComponent(location.pathname)}`;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error ?? "Le serveur n'a pas pu faire ça.");
  return data as T;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
