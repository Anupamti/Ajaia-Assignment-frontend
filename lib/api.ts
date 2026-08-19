import type { DocumentDetail, DocumentListItem, User, VersionDetail, VersionListItem } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers:
      options.body instanceof FormData
        ? options.headers
        : { "Content-Type": "application/json", ...options.headers },
  });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const data = await res.json();
      detail = data.detail ?? detail;
    } catch {
      // response body wasn't JSON; fall back to statusText
    }
    throw new ApiError(res.status, detail);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  listUsers: () => request<User[]>("/api/users"),
  me: () => request<User>("/api/auth/me"),
  login: (userId: string) =>
    request<User>("/api/auth/login", { method: "POST", body: JSON.stringify({ user_id: userId }) }),
  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),

  listDocuments: () => request<DocumentListItem[]>("/api/documents"),
  createDocument: (title: string) =>
    request<DocumentDetail>("/api/documents", { method: "POST", body: JSON.stringify({ title }) }),
  getDocument: (id: string) => request<DocumentDetail>(`/api/documents/${id}`),
  updateDocument: (id: string, payload: { title?: string; content_html?: string }) =>
    request<DocumentDetail>(`/api/documents/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  shareDocument: (id: string, userId: string) =>
    request<DocumentDetail>(`/api/documents/${id}/share`, {
      method: "POST",
      body: JSON.stringify({ user_id: userId }),
    }),
  uploadDocument: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<DocumentDetail>("/api/documents/upload", { method: "POST", body: form });
  },

  listVersions: (documentId: string) =>
    request<VersionListItem[]>(`/api/documents/${documentId}/versions`),
  getVersion: (documentId: string, versionId: string) =>
    request<VersionDetail>(`/api/documents/${documentId}/versions/${versionId}`),
  restoreVersion: (documentId: string, versionId: string) =>
    request<DocumentDetail>(`/api/documents/${documentId}/versions/${versionId}/restore`, {
      method: "POST",
    }),
};
