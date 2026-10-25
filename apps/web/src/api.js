export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const body = options.body === undefined ? undefined : JSON.stringify(options.body);
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(path, {
    method: options.method || "GET",
    credentials: "include",
    headers,
    body,
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }
  if (!response.ok) {
    const error = new Error(data?.error || response.statusText);
    error.status = response.status;
    error.detail = text;
    throw error;
  }
  return data;
}

export function pounds(pence) {
  const amount = Number(pence) || 0;
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  return `${sign}£${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}
