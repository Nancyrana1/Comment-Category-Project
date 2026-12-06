export const API_BASE =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

export async function apiFetch(
  path,
  { method = "GET", body, token, userId, email, signal } = {}
) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (userId) headers["X-User-Id"] = userId;
  if (email) headers["X-User-Email"] = email;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    const connection = new Error(
      `Could not connect to the API at ${API_BASE}. Start the backend from the backend folder with ".\\venv\\Scripts\\python.exe -m uvicorn main:app --reload".`
    );
    connection.status = 0;
    throw connection;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(
      data.detail || data.message || `Server error (${response.status})`
    );
    error.status = response.status;
    throw error;
  }
  return data;
}
