import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import CyberpunkPrototype from "../../src/prototypes/cyberpunk/CyberpunkPrototype.jsx";
import { mockFetch } from "./fetchMock.js";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import CampaignShell from "../../src/features/campaign/components/CampaignShell.jsx";
import CampaignNavigation from "../../src/features/campaign/components/CampaignNavigation.jsx";
import Header from "../../src/components/Header.jsx";
import i18n from "../../src/i18n.js";
import { resolveCampaignTheme } from "../../src/features/campaign/themes/campaignThemeRegistry.js";
import { AuthContext } from "../../src/context/AuthContextObject.js";
import { NotificationContext } from "../../src/context/NotificationContextObject.js";

afterEach(() => {
  cleanup();
  delete document.body.dataset.theme;
});

describe("Cyberpunk campaign visual reference", () => {
  it("hides the currently displayed section from campaign navigation", () => {
    render(<CyberpunkPrototype />);

    expect(screen.getByRole("heading", { name: "Communication" })).toBeTruthy();
    const navigation = within(screen.getByRole("navigation", { name: "Navigation de campagne" }));
    expect(navigation.queryByRole("button", { name: "Communication" })).toBeNull();
    expect(navigation.getAllByRole("button").map((button) => button.textContent.trim())).toEqual([
      "Personnages",
      "Carte",
      "Paramètres",
    ]);

    fireEvent.click(navigation.getByRole("button", { name: "Carte" }));

    expect(screen.getByRole("heading", { name: "Carte" })).toBeTruthy();
    expect(navigation.queryByRole("button", { name: "Carte" })).toBeNull();
    expect(navigation.getByRole("button", { name: "Communication" })).toBeTruthy();
    expect(navigation.getAllByRole("button")).toHaveLength(3);
  });

  it("keeps sample messages local and accepts a local draft", () => {
    render(<CyberpunkPrototype />);

    expect(screen.getByText(/J’ai repéré un convoi sur le port/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Message du mur"), {
      target: { value: "Message de recette locale" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Envoyer le message" }));

    expect(screen.getByText("Message de recette locale")).toBeTruthy();
    expect(screen.getByLabelText("Message du mur").value).toBe("");
  });

  it("rejects query mismatches and unexpected errors absorbed by callers", async () => {
    const fetchMock = mockFetch(async (_url, _init, request) => {
      if (request.path === "/api/friends") throw new Error("fixture failed");
      return { ok: true };
    }, [
      { method: "GET", path: "/api/campaigns", query: { campaignId: "5" } },
      { method: "GET", path: "/api/friends" },
    ]);

    await fetch("/api/campaigns?campaignId=50");
    await fetch("/api/friends").catch(() => undefined);

    expect(() => fetchMock.assertComplete()).toThrow("HTTP mock contract failed");
  });

  it("routes campaign navigation and removes the currently active bubble", () => {
    document.body.dataset.theme = "dark-fantasy";
    render(
      <I18nextProvider i18n={i18n}>
        <AuthContext.Provider value={{ isAuthenticated: true, user: { username: "Sol" } }}>
          <NotificationContext.Provider value={{ addNotification: () => undefined }}>
            <MemoryRouter initialEntries={["/campaigns/5/wall"]}>
              <Routes>
                <Route
                  path="/campaigns/:campaignId/*"
                  element={(
                    <CampaignShell campaign={{ id: 5, title: "Night City", theme: "Cyberpunk 2077", joinCode: "NEON42" }} campaignId="5" isMj>
                      <h1>Mur de campagne</h1>
                    </CampaignShell>
                  )}
                />
              </Routes>
            </MemoryRouter>
          </NotificationContext.Provider>
        </AuthContext.Provider>
      </I18nextProvider>
    );

    const navigation = within(screen.getByRole("navigation", { name: "Navigation de campagne" }));
    expect(navigation.queryByRole("link", { name: "Communication" })).toBeNull();
    expect(navigation.getByRole("link", { name: "Personnages" }).getAttribute("href")).toBe("/campaigns/5/characters");
    expect(navigation.getByRole("link", { name: "Carte" }).getAttribute("href")).toBe("/campaigns/5/map");
    expect(navigation.getByRole("link", { name: "Paramètres" }).getAttribute("href")).toBe("/campaigns/5/settings");
    expect(document.querySelector(".cp-live-campaign").dataset.campaignTheme).toBe("cyberpunk");
    expect(document.body.dataset.theme).toBe("dark-fantasy");
    expect(screen.getByRole("complementary", { name: "Journal de campagne" })).toBeTruthy();
    expect(screen.getAllByText("Night City")).toHaveLength(2);
    expect(screen.getAllByText("Cyberpunk 2077")).toHaveLength(2);
    expect(screen.getAllByText("NEON42")).toHaveLength(1);
    expect(screen.getByText("Sol")).toBeTruthy();
    expect(screen.getByText("MJ")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Accéder au lanceur de dés" }).getAttribute("href")).toBe("#campaign-dice-launcher");
    expect(screen.queryByText(/Saison|Épisode|Durée estimée|Synopsis/)).toBeNull();
    expect(screen.getByRole("heading", { name: "Mur de campagne" })).toBeTruthy();

    fireEvent.click(navigation.getByRole("link", { name: "Personnages" }));
    expect(navigation.queryByRole("link", { name: "Personnages" })).toBeNull();
    expect(navigation.getByRole("link", { name: "Communication" }).getAttribute("href")).toBe("/campaigns/5/wall");
  });

  it("selects only the implemented Cyberpunk skin and does not infer a campaign theme", () => {
    expect(resolveCampaignTheme("Cyberpunk 2077").id).toBe("cyberpunk");
    expect(resolveCampaignTheme("cyberpunk").assets).toBe("cyberpunk");
    expect(resolveCampaignTheme("cyber").id).toBe("cyberpunk");
    expect(resolveCampaignTheme("Fantasy").id).toBe("generic");
    expect(resolveCampaignTheme(null).id).toBe("generic");
  });

  it("shows common settings navigation to members while individual actions remain permission-gated", () => {
    render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={["/campaigns/5/wall"]}>
          <CampaignNavigation campaignId="5" isMj={false} />
        </MemoryRouter>
      </I18nextProvider>
    );

    expect(screen.getByRole("link", { name: "Paramètres" })).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Navigation de campagne" }).querySelectorAll("a")).toHaveLength(3);
  });

  it("keeps the existing global header off campaign routes only", () => {
    const renderHeader = (path) => render(
      <I18nextProvider i18n={i18n}>
        <AuthContext.Provider value={{ isAuthenticated: false, user: null }}>
          <NotificationContext.Provider value={{ addNotification: () => undefined }}>
            <MemoryRouter initialEntries={[path]}><Header /></MemoryRouter>
          </NotificationContext.Provider>
        </AuthContext.Provider>
      </I18nextProvider>
    );

    const campaignHeader = renderHeader("/campaigns/5/wall");
    expect(campaignHeader.container.querySelector("header")).toBeNull();
    campaignHeader.unmount();

    renderHeader("/dashboard");
    expect(screen.getByRole("link", { name: /Se connecter|Log in/i })).toBeTruthy();
  });
});
