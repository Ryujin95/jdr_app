export const campaignThemeRegistry = Object.freeze({
  cyberpunk: Object.freeze({
    id: "cyberpunk",
    label: "Cyberpunk",
    assets: "cyberpunk",
  }),
  generic: Object.freeze({
    id: "generic",
    label: null,
    assets: null,
  }),
});

export function resolveCampaignTheme(theme) {
  const normalizedTheme = String(theme || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

  if (normalizedTheme === "cyber" || normalizedTheme.includes("cyberpunk")) {
    return campaignThemeRegistry.cyberpunk;
  }
  return campaignThemeRegistry.generic;
}
