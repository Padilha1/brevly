import { getClientId } from "./client-id";

export type Link = {
  id: string;
  originalUrl: string;
  shortCode: string;
  shortUrl: string;
  createdAt: string;
  accessCount: number;
};

export type CreateLinkInput = {
  originalUrl: string;
  shortCode?: string;
};

const apiUrl = import.meta.env.VITE_BACKEND_URL ?? "http://localhost:3333";
const frontendUrl = import.meta.env.VITE_FRONTEND_URL ?? globalThis.location?.origin ?? "http://localhost:5173";

function getHeaders(init?: RequestInit) {
  return {
    "Content-Type": "application/json",
    "x-client-id": getClientId(),
    ...init?.headers
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, {
    headers: getHeaders(init),
    ...init
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const message = payload?.message ?? "Erro inesperado";
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export async function listLinks() {
  const response = await request<{ links: Link[] }>("/links");
  return response.links;
}

export async function createLink(input: CreateLinkInput) {
  return request<Link>("/links", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function deleteLink(id: string) {
  return request<void>(`/links/${id}`, {
    method: "DELETE"
  });
}

export async function exportLinks() {
  return request<{ url: string }>("/links/export");
}

export async function resolveLink(shortCode: string) {
  return request<{ originalUrl: string }>(`/links/resolve/${shortCode}`, {
    headers: {
      "Content-Type": "application/json"
    }
  });
}

export function getFrontendUrl() {
  return frontendUrl;
}
