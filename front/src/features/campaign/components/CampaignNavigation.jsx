import { NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";

const navigationItems = [
  { section: "wall", label: "Communication", icon: "chat", suffix: "wall" },
  { section: "characters", label: "Personnages", icon: "people", suffix: "characters" },
  { section: "map", label: "Carte", icon: "map", suffix: "map" },
];

const glyphs = {
  chat: "M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm4 5h6m-6 4h4",
  people: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4m-4-12a4 4 0 0 1 0 8M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
  map: "m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15",
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v2m0 14v2m9-9h-2M5 12H3m15.36-6.36-1.42 1.42M7.06 16.94l-1.42 1.42m12.72 0-1.42-1.42M7.06 7.06 5.64 5.64",
};

function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={glyphs[name]} />
    </svg>
  );
}

function NavigationLink({ campaignId, item }) {
  const to = `/campaigns/${encodeURIComponent(String(campaignId))}/${item.suffix}`;

  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) => `cp-nav-tile cp-nav-tile--${item.section}${isActive ? " is-active" : ""}`}
      aria-label={item.label}
    >
      <span className={`cp-nav-art cp-art cp-art--${item.section}`} aria-hidden="true" />
      <span className="cp-nav-caption">
        <span className="cp-nav-icon"><Icon name={item.icon} /></span>
        {item.label}
      </span>
    </NavLink>
  );
}

export default function CampaignNavigation({ campaignId }) {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const basePath = `/campaigns/${encodeURIComponent(String(campaignId))}/`;
  const items = [
    ...navigationItems.map((item) => ({ ...item, label: t(`campaign.navigation.${item.section}`) })),
    { section: "settings", label: t("campaign.navigation.settings"), icon: "settings", suffix: "settings" },
  ];

  return (
    <nav className="cp-navigation" aria-label="Navigation de campagne">
      {items
        .filter((item) => pathname !== `${basePath}${item.suffix}`)
        .map((item) => <NavigationLink campaignId={campaignId} item={item} key={item.section} />)}
    </nav>
  );
}
