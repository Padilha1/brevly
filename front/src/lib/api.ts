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

const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3333";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...init?.headers
    },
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

export function getExportUrl() {
  return `${apiUrl}/links/export`;
}
