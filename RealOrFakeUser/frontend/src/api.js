const DEFAULT_API_BASE = "http://127.0.0.1:8000";

export function getApiBase() {
  return import.meta.env.VITE_API_BASE || DEFAULT_API_BASE;
}

async function parseJsonResponse(res) {
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { status: "ERROR", msg: text || "Non-JSON response" };
  }
  if (!res.ok) return { status: "ERROR", httpStatus: res.status, ...data };
  return data;
}

export async function getJson(path) {
  const apiBase = getApiBase();
  const res = await fetch(`${apiBase}${path}`);
  return parseJsonResponse(res);
}

export async function postJson(path, payload) {
  const apiBase = getApiBase();
  const res = await fetch(`${apiBase}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return parseJsonResponse(res);
}

