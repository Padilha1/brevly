const storageKey = "brevly:client-id";

export function getClientId() {
  const storedClientId = localStorage.getItem(storageKey);

  if (storedClientId) {
    return storedClientId;
  }

  const clientId = crypto.randomUUID();
  localStorage.setItem(storageKey, clientId);

  return clientId;
}
