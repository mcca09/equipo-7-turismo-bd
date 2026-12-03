export async function apiRequest(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || `Error HTTP ${response.status}`);
    err.status = response.status;
    err.pgCode = data.pgCode || null;
    throw err;
  }
  return data;
}
