import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import CampaignSettingsPage from "../../src/pages/CampaignSettingsPage.jsx";
import i18n from "../../src/i18n.js";
import { AuthContext } from "../../src/context/AuthContextObject.js";
import { NotificationContext } from "../../src/context/NotificationContextObject.js";
import { mockFetch } from "./fetchMock.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function jsonResponse(value, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => "application/json" },
    json: async () => value,
  };
}

function CampaignContext({ initiallyMj = true, onRoleChange }) {
  const [isMjInThisCampaign, setIsMj] = useState(initiallyMj);
  const updateRole = (role) => {
    setIsMj(role === "MJ");
    onRoleChange?.(role);
  };

  return <Outlet context={{ campaignId: "5", campaign: { title: "Night City", joinCode: "NEON42" }, isMjInThisCampaign, onCampaignRoleChange: updateRole }} />;
}

function renderSettings(initiallyMj = true) {
  return render(
    <I18nextProvider i18n={i18n}>
      <AuthContext.Provider value={{ token: "test-jwt", user: { id: 7 }, isAuthenticated: true }}>
        <NotificationContext.Provider value={{ addNotification: vi.fn() }}>
          <MemoryRouter initialEntries={["/campaigns/5/settings"]}>
            <Routes>
              <Route path="/campaigns/:id" element={<CampaignContext initiallyMj={initiallyMj} />}>
                <Route path="settings" element={<CampaignSettingsPage />} />
              </Route>
              <Route path="/dashboard" element={<p>Dashboard chargé</p>} />
            </Routes>
          </MemoryRouter>
        </NotificationContext.Provider>
      </AuthContext.Provider>
    </I18nextProvider>
  );
}

describe("campaign settings", () => {
  it("shows members the invitation code and leave action without exposing MJ-only controls", () => {
    renderSettings(false);

    expect(screen.getByRole("heading", { name: "Code d'invitation" })).toBeTruthy();
    expect(screen.getByText("NEON42")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Quitter la campagne" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Supprimer la campagne" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Cartes de campagne" })).toBeNull();
  });

  it("requires the MJ to transfer responsibility before leaving the campaign", () => {
    renderSettings(true);

    expect(screen.getByRole("heading", { name: "Transférer le rôle MJ" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Quitter la campagne" })).toBeNull();
  });

  it("leaves through the existing membership endpoint and returns to the dashboard", async () => {
    const fetchMock = mockFetch(async () => jsonResponse({ success: true }), [
      { method: "DELETE", path: "/api/campaigns/5/leave", headers: { authorization: "Bearer test-jwt" } },
    ]);
    vi.stubGlobal("confirm", vi.fn(() => true));

    renderSettings(false);
    fireEvent.click(screen.getByRole("button", { name: "Quitter la campagne" }));

    expect(await screen.findByText("Dashboard chargé")).toBeTruthy();
    fetchMock.assertComplete();
  });

  it("loads campaign members and transfers the role using the existing API contract", async () => {
    const fetchMock = mockFetch(async (_url, _init, request) => {
      if (request.path === "/api/maps") return jsonResponse([]);
      if (request.path === "/api/campaigns/5/members") return jsonResponse([
        { id: 7, username: "Max", role: "MJ" },
        { id: 8, username: "Nyx", role: "Player" },
      ]);
      if (request.path === "/api/campaigns/5/transfer-mj") return jsonResponse({ success: true });
      throw new Error(`Unexpected request ${request.method} ${request.path}`);
    }, [
      { method: "GET", path: "/api/maps", query: { campaignId: "5" }, headers: { authorization: "Bearer test-jwt" } },
      { method: "GET", path: "/api/campaigns/5/members", headers: { authorization: "Bearer test-jwt" } },
      { method: "PUT", path: "/api/campaigns/5/transfer-mj", headers: { authorization: "Bearer test-jwt" }, body: { userId: 8 } },
    ]);
    vi.stubGlobal("confirm", vi.fn(() => true));

    renderSettings();
    await screen.findByRole("heading", { name: "Cartes de campagne" });
    fireEvent.click(screen.getByRole("button", { name: "Choisir un joueur" }));
    await screen.findByRole("option", { name: "Nyx" });
    fireEvent.click(screen.getByRole("button", { name: "Transférer le rôle MJ" }));

    await waitFor(() => expect(screen.queryByRole("button", { name: "Supprimer la campagne" })).toBeNull());
    fetchMock.assertComplete();
  });
});
