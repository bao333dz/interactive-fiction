export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest(url, options = {}) {
  const { headers, body, ...fetchOptions } = options;
  const requestHeaders = new Headers(headers);

  if (!requestHeaders.has("Accept")) {
    requestHeaders.set("Accept", "application/json");
  }

  const requestOptions = {
    ...fetchOptions,
    headers: requestHeaders,
  };

  if (body !== undefined) {
    if (typeof body === "string") {
      requestOptions.body = body;
    } else {
      if (!requestHeaders.has("Content-Type")) {
        requestHeaders.set("Content-Type", "application/json");
      }
      requestOptions.body = JSON.stringify(body);
    }
  }

  const response = await fetch(url, requestOptions);

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const data = contentType.includes("json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof data?.error === "string"
        ? data.error
        : typeof data === "string" && data.trim()
          ? data
          : `Request failed with status ${response.status}.`;
    const details =
      data && typeof data === "object" ? data.details : undefined;

    throw new ApiError(message, response.status, details);
  }

  return data;
}

export function showLoading(statusElement, message = "Loading...") {
  setStatus(statusElement, "loading", message);
}

export function showError(statusElement, error) {
  const message = error instanceof Error ? error.message : String(error);
  setStatus(statusElement, "error", message);
}

export function clearStatus(statusElement) {
  statusElement.textContent = "";
  delete statusElement.dataset.state;
  statusElement.removeAttribute("role");
  statusElement.removeAttribute("aria-live");
}

function setStatus(statusElement, state, message) {
  statusElement.dataset.state = state;
  statusElement.textContent = message;
  statusElement.setAttribute("role", state === "error" ? "alert" : "status");
  statusElement.setAttribute(
    "aria-live",
    state === "error" ? "assertive" : "polite",
  );
}
