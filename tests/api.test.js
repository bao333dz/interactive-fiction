import assert from "node:assert/strict";
import test from "node:test";
import {
  ApiError,
  apiRequest,
  clearStatus,
  showError,
  showLoading,
} from "../public/js/api.js";

test("returns null for 204 without parsing a response body", async () => {
  const originalFetch = globalThis.fetch;
  let parsed = false;
  globalThis.fetch = async () => ({
    status: 204,
    headers: {
      get() {
        throw new Error("A 204 response should not inspect its body.");
      },
    },
    json() {
      parsed = true;
      throw new Error("A 204 response should not be parsed.");
    },
  });

  try {
    assert.equal(await apiRequest("/api/stories/1", { method: "DELETE" }), null);
    assert.equal(parsed, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("rejects unsuccessful responses with the API error and details", async () => {
  const originalFetch = globalThis.fetch;
  const details = { unreachable: [{ id: 9, title: "The attic" }] };
  globalThis.fetch = async () => ({
    status: 409,
    ok: false,
    headers: { get: () => "application/json" },
    json: async () => ({
      error: "This story cannot be published.",
      details,
    }),
  });

  try {
    await assert.rejects(
      apiRequest("/api/stories/1/publish", { method: "POST" }),
      (error) => {
        assert.ok(error instanceof ApiError);
        assert.equal(error.message, "This story cannot be published.");
        assert.equal(error.status, 409);
        assert.deepEqual(error.details, details);
        return true;
      },
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("serializes object bodies as JSON", async () => {
  const originalFetch = globalThis.fetch;
  let receivedOptions;
  globalThis.fetch = async (_url, options) => {
    receivedOptions = options;
    return {
      status: 201,
      ok: true,
      headers: { get: () => "application/json" },
      json: async () => ({ id: 1, title: "A story" }),
    };
  };

  try {
    const result = await apiRequest("/api/stories", {
      method: "POST",
      body: { title: "A story" },
    });

    assert.deepEqual(result, { id: 1, title: "A story" });
    assert.equal(receivedOptions.headers.get("Content-Type"), "application/json");
    assert.equal(receivedOptions.headers.get("Accept"), "application/json");
    assert.equal(receivedOptions.body, JSON.stringify({ title: "A story" }));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("updates and clears accessible loading and error status", () => {
  const attributes = {};
  const element = {
    dataset: {},
    textContent: "",
    setAttribute(name, value) {
      attributes[name] = value;
    },
    removeAttribute(name) {
      delete attributes[name];
    },
  };

  showLoading(element);
  assert.equal(element.dataset.state, "loading");
  assert.equal(element.textContent, "Loading...");
  assert.equal(attributes.role, "status");
  assert.equal(attributes["aria-live"], "polite");

  showError(element, new ApiError("Request failed.", 500));
  assert.equal(element.dataset.state, "error");
  assert.equal(element.textContent, "Request failed.");
  assert.equal(attributes.role, "alert");
  assert.equal(attributes["aria-live"], "assertive");

  clearStatus(element);
  assert.equal(element.textContent, "");
  assert.equal("state" in element.dataset, false);
  assert.equal("role" in attributes, false);
  assert.equal("aria-live" in attributes, false);
});
