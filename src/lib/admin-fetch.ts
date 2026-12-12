"use client";

export function getAdminAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("sh_fragrance_auth_token_v1");
}

export function getAdminAuthHeaders(extra?: Record<string, string>): HeadersInit {
  const token = getAdminAuthToken();
  return {
    ...(extra || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function adminFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getAdminAuthToken();
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers: Record<string, string> = {};

  if (!isFormData) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  return fetch(url, {
    ...options,
    credentials: "same-origin",
    headers: {
      ...headers,
      ...(options.headers as Record<string, string> | undefined),
    },
  });
}

export async function uploadAdminImages(files: FileList | File[], folder: string = "products"): Promise<string[]> {
  const formData = new FormData();
  formData.append("folder", folder);
  const arr = Array.from(files);
  for (const f of arr) {
    formData.append("files", f);
  }

  const res = await adminFetch("/api/upload", {
    method: "POST",
    body: formData,
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Image upload failed.");
  }
  return Array.isArray(data.urls) ? data.urls : data.url ? [data.url] : [];
}
