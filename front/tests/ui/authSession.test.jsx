import { useContext } from "react";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../src/context/AuthContextObject.js";
import { renderWithAppProviders } from "./test-utils.jsx";
import { mockFetch } from "./fetchMock.js";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

function jsonResponse(value, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => "application/json" },
    json: async () => value,
    text: async () => JSON.stringify(value),
  };
}

function AuthControls() {
  const { login, token, user, logout } = useContext(AuthContext);

  return (
    <>
      <button type="button" onClick={() => void login("player@example.test", "secret")}>
        Sign in
      </button>
      <output aria-label="Session token">{token || "none"}</output>
      <output aria-label="Session user">{user?.email || "none"}</output>
      <button type="button" onClick={logout}>Sign out</button>
    </>
  );
}

describe("authentication session", () => {
  it("logs in, loads /me, prefetches friends, and then stores the session", async () => {
    const requests = [];
    const fetchMock = mockFetch(async (url, init, request) => {
      requests.push({ url, init });

      if (request.path === "/api/login_check") return jsonResponse({ token: "test-jwt" });
      if (request.path === "/api/me") {
        expect(init.headers.Authorization).toBe("Bearer test-jwt");
        expect(JSON.parse(localStorage.getItem("auth"))).toEqual({
          token: "test-jwt",
          user: null,
        });
        return jsonResponse({ id: 7, email: "player@example.test" });
      }
      if (request.path === "/api/friends") return jsonResponse([]);
      if (request.path === "/api/friends/requests") {
        return jsonResponse({ incoming: [], outgoing: [] });
      }

      throw new Error(`Unexpected test request: ${url}`);
    }, [
      { method: "POST", path: "/api/login_check", body: { email: "player@example.test", password: "secret" } },
      { method: "GET", path: "/api/me", headers: { authorization: "Bearer test-jwt" } },
      { method: "GET", path: "/api/friends", headers: { authorization: "Bearer test-jwt" } },
      { method: "GET", path: "/api/friends/requests", headers: { authorization: "Bearer test-jwt" } },
    ]);

    renderWithAppProviders(<AuthControls />);
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(screen.getByLabelText("Session token").textContent).toBe("test-jwt");
      expect(screen.getByLabelText("Session user").textContent).toBe("player@example.test");
    });

    expect(requests.map(({ url }) => url.split("/").slice(-1)[0])).toEqual([
      "login_check",
      "me",
      "friends",
      "requests",
    ]);
    expect(JSON.parse(requests[0].init.body)).toEqual({
      email: "player@example.test",
      password: "secret",
    });
    expect(JSON.parse(localStorage.getItem("auth"))).toEqual({
      token: "test-jwt",
      user: { id: 7, email: "player@example.test" },
    });
    fetchMock.assertComplete();
  });

  it("restores a stored session from /me and clears it on logout", async () => {
    localStorage.setItem("auth", JSON.stringify({
      token: "saved-jwt",
      user: { id: 7, email: "old@example.test" },
    }));
    const fetchMock = mockFetch(async (_url, _init, request) => {
      if (request.path === "/api/me") return jsonResponse({ id: 7, email: "player@example.test" });
      if (request.path === "/api/friends") return jsonResponse([]);
      if (request.path === "/api/friends/requests") return jsonResponse({ incoming: [], outgoing: [] });
      throw new Error(`Unexpected test request: ${request.method} ${request.path}`);
    }, [
      { method: "GET", path: "/api/me", headers: { authorization: "Bearer saved-jwt" } },
      { method: "GET", path: "/api/friends", headers: { authorization: "Bearer saved-jwt" } },
      { method: "GET", path: "/api/friends/requests", headers: { authorization: "Bearer saved-jwt" } },
    ]);

    renderWithAppProviders(<AuthControls />);

    await waitFor(() => {
      expect(screen.getByLabelText("Session token").textContent).toBe("saved-jwt");
      expect(screen.getByLabelText("Session user").textContent).toBe("player@example.test");
      expect(fetchMock).toHaveBeenCalledTimes(3);
    });
    expect(JSON.parse(localStorage.getItem("auth"))).toEqual({
      token: "saved-jwt",
      user: { id: 7, email: "player@example.test" },
    });
    fetchMock.assertComplete();

    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(screen.getByLabelText("Session token").textContent).toBe("none");
    expect(localStorage.getItem("auth")).toBeNull();
  });

  it("clears a persisted session when /me rejects its JWT", async () => {
    localStorage.setItem("auth", JSON.stringify({
      token: "expired-jwt",
      user: { id: 7, email: "player@example.test" },
    }));
    const fetchMock = mockFetch(async () => jsonResponse({ message: "Unauthorized" }, 401), [
      { method: "GET", path: "/api/me", headers: { authorization: "Bearer expired-jwt" } },
    ]);

    renderWithAppProviders(<AuthControls />);

    await waitFor(() => expect(screen.getByLabelText("Session token").textContent).toBe("none"));
    expect(localStorage.getItem("auth")).toBeNull();
    fetchMock.assertComplete();
  });
});
