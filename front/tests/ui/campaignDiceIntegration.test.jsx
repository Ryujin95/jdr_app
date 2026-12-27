import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import CampaignPage from "../../src/pages/CampaignPage.jsx";
import i18n from "../../src/i18n.js";
import { AuthContext } from "../../src/context/AuthContextObject.js";
import { NotificationContext } from "../../src/context/NotificationContextObject.js";
import { mockFetch } from "./fetchMock.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("campaign dice integration", () => {
  it("keeps the existing dice launcher reachable from the campaign header", async () => {
    const fetchMock = mockFetch(async () => ({
      ok: true,
      status: 200,
      headers: { get: () => "application/json" },
      json: async () => ({
        id: 5,
        title: "Night City",
        theme: "Cyberpunk 2077",
        role: "MJ",
      }),
    }), [
      { method: "GET", path: "/api/campaigns/5", headers: { authorization: "Bearer test-jwt" } },
    ]);

    render(
      <I18nextProvider i18n={i18n}>
        <AuthContext.Provider value={{ token: "test-jwt", user: { id: 7, roles: [] }, isAuthenticated: true }}>
          <NotificationContext.Provider value={{ addNotification: () => undefined }}>
            <MemoryRouter initialEntries={["/campaigns/5/wall"]}>
              <Routes>
                <Route path="/campaigns/:id" element={<CampaignPage />}>
                  <Route path="wall" element={<h2>Mur de campagne</h2>} />
                </Route>
              </Routes>
            </MemoryRouter>
          </NotificationContext.Provider>
        </AuthContext.Provider>
      </I18nextProvider>
    );

    const launcherLink = screen.getByRole("link", { name: "Accéder au lanceur de dés" });
    expect(launcherLink.getAttribute("href")).toBe("#campaign-dice-launcher");
    const launcher = document.getElementById("campaign-dice-launcher");
    expect(launcher).toBeTruthy();
    expect(launcher.contains(screen.getByRole("button", { name: "Lancer de dés" }))).toBe(true);
    fetchMock.assertComplete();
  });
});
