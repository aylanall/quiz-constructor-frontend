import { afterEach, describe, expect, it, vi } from "vitest";
import {
  apiRequest,
  normalizeServerUrl,
  readSavedServerUrl,
  saveServerUrl,
} from "./api.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("server URL settings", () => {
  it("removes trailing slashes", () => {
    expect(normalizeServerUrl(" http://localhost:8000/// ")).toBe(
      "http://localhost:8000"
    );
  });

  it("rejects an invalid URL", () => {
    expect(() => normalizeServerUrl("not-a-url")).toThrow(
      "Проверь адрес сервера"
    );
  });

  it("saves and reads the server URL", () => {
    const values = new Map();
    const storage = {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    };

    saveServerUrl("http://localhost:8000/", storage);
    expect(readSavedServerUrl(storage)).toBe("http://localhost:8000");
  });
});

describe("API requests", () => {
  it("sends a POST request as JSON", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: 7 }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await apiRequest("/quizzes", {
      baseUrl: "http://localhost:8000",
      method: "POST",
      body: { title: "Тест" },
    });

    expect(result).toEqual({ id: 7 });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8000/quizzes",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Тест" }),
      })
    );
  });

  it("shows a readable server error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ detail: "Викторина не найдена" }),
      })
    );

    await expect(
      apiRequest("/quizzes/999", { baseUrl: "http://localhost:8000" })
    ).rejects.toThrow("Викторина не найдена");
  });
});
