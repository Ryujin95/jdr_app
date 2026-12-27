import { vi } from "vitest";

function requestDetails(input, init = {}) {
  const rawUrl = typeof input === "string" ? input : input.url;
  const url = new URL(rawUrl, window.location.origin);
  return {
    method: (init.method || (input instanceof Request ? input.method : "GET")).toUpperCase(),
    path: url.pathname,
    query: Object.fromEntries([...url.searchParams.entries()].sort(([left], [right]) => left.localeCompare(right))),
    headers: Object.fromEntries(Object.entries(init.headers || {}).map(([name, value]) => [name.toLowerCase(), value])),
    body: init.body,
    init,
    url: url.toString(),
  };
}

function normalizedQuery(query = {}) {
  return Object.fromEntries(Object.entries(query).sort(([left], [right]) => left.localeCompare(right)));
}

function recordMismatch(mismatches, message) {
  mismatches.push(new Error(message));
}

export function mockFetch(handler, expectedRequests) {
  let nextRequestIndex = 0;
  const mismatches = [];
  const fetchMock = vi.fn(async (input, init = {}) => {
    const actual = requestDetails(input, init);
    const expected = expectedRequests[nextRequestIndex];
    nextRequestIndex += 1;

    if (!expected) {
      recordMismatch(mismatches, `Unexpected request ${actual.method} ${actual.path}`);
    } else {
      if (actual.method !== expected.method.toUpperCase()) {
        recordMismatch(mismatches, `Expected ${expected.method} ${expected.path}, received ${actual.method} ${actual.path}`);
      }
      if (actual.path !== expected.path) {
        recordMismatch(mismatches, `Expected path ${expected.path}, received ${actual.path}`);
      }
      if (JSON.stringify(actual.query) !== JSON.stringify(normalizedQuery(expected.query))) {
        recordMismatch(mismatches, `Unexpected query on ${actual.method} ${actual.path}`);
      }
      for (const [name, value] of Object.entries(expected.headers || {})) {
        if (actual.headers[name.toLowerCase()] !== value) {
          recordMismatch(mismatches, `Unexpected ${name} header on ${actual.method} ${actual.path}`);
        }
      }
      if (expected.body !== undefined) {
        let body = actual.body;
        try {
          body = typeof body === "string" ? JSON.parse(body) : body;
        } catch {
          recordMismatch(mismatches, `Invalid JSON body on ${actual.method} ${actual.path}`);
        }
        if (JSON.stringify(body) !== JSON.stringify(expected.body)) {
          recordMismatch(mismatches, `Unexpected body on ${actual.method} ${actual.path}`);
        }
      }
    }

    try {
      return await handler(actual.url, actual.init, actual);
    } catch (error) {
      recordMismatch(mismatches, `Fetch handler failed for ${actual.method} ${actual.path}: ${error.message}`);
      throw error;
    }
  });

  fetchMock.assertComplete = () => {
    if (nextRequestIndex !== expectedRequests.length) {
      recordMismatch(mismatches, `Expected ${expectedRequests.length} requests, received ${nextRequestIndex}`);
    }
    if (mismatches.length > 0) {
      const error = new Error("HTTP mock contract failed");
      error.causes = mismatches;
      throw error;
    }
  };

  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
