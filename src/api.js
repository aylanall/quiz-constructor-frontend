export const DEFAULT_SERVER_URL = "http://127.0.0.1:8000";
const STORAGE_KEY = "quizConstructorServerUrl";

export function normalizeServerUrl(value) {
  const input = String(value ?? "").trim();

  if (!input) {
    throw new Error("Укажи адрес сервера.");
  }

  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    throw new Error("Проверь адрес сервера. Пример: http://localhost:8000");
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Адрес сервера должен начинаться с http:// или https://");
  }

  return input.replace(/\/+$/, "");
}

export function readSavedServerUrl(storage = globalThis.localStorage) {
  try {
    return storage?.getItem(STORAGE_KEY) || DEFAULT_SERVER_URL;
  } catch {
    return DEFAULT_SERVER_URL;
  }
}

export function saveServerUrl(value, storage = globalThis.localStorage) {
  const normalized = normalizeServerUrl(value);

  try {
    storage?.setItem(STORAGE_KEY, normalized);
  } catch {
    // The app can still work for this session when browser storage is unavailable.
  }

  return normalized;
}

export async function apiRequest(path, { baseUrl, method = "GET", body } = {}) {
  const base = normalizeServerUrl(baseUrl);
  const options = {
    method,
    headers: {},
  };

  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${base}${path}`, options);
  } catch {
    throw new Error(
      "Не удалось связаться с сервером. Проверь его адрес, запуск и доступность."
    );
  }

  if (response.status === 204) {
    return null;
  }

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const detail = payload.detail;
    const message = Array.isArray(detail)
      ? detail.map((item) => item.msg || "Ошибка проверки данных").join("; ")
      : detail || `Ошибка сервера (${response.status})`;

    throw new Error(message);
  }

  return payload;
}

export const quizApi = {
  health: (baseUrl) => apiRequest("/health", { baseUrl }),
  list: (baseUrl) => apiRequest("/quizzes", { baseUrl }),
  get: (baseUrl, id) => apiRequest(`/quizzes/${id}`, { baseUrl }),
  getForEdit: (baseUrl, id) =>
    apiRequest(`/quizzes/${id}/editor`, { baseUrl }),
  create: (baseUrl, data) =>
    apiRequest("/quizzes", { baseUrl, method: "POST", body: data }),
  update: (baseUrl, id, data) =>
    apiRequest(`/quizzes/${id}`, { baseUrl, method: "PUT", body: data }),
  remove: (baseUrl, id) =>
    apiRequest(`/quizzes/${id}`, { baseUrl, method: "DELETE" }),
  submit: (baseUrl, id, answers) =>
    apiRequest(`/quizzes/${id}/submit`, {
      baseUrl,
      method: "POST",
      body: { answers },
    }),
};
