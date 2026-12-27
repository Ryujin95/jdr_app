import { useContext, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { API_URL } from "../../../config.js";
import { AuthContext } from "../../../context/AuthContextObject.js";
import defaultAvatar from "../../../assets/kenichi.png";
import RightSidebar from "../../../components/RightSidebar.jsx";

const glyphs = {
  die: "m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10 9-5M3 7l9 5v10m-1-12v.01m-4-1v.01m7 6v.01",
  people: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4m-4-12a4 4 0 0 1 0 8M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
  chevron: "m5 9 7 7 7-7",
};

function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={glyphs[name]} />
    </svg>
  );
}

export default function CampaignHeader({ campaign, campaignId, isMj }) {
  const { isAuthenticated, user } = useContext(AuthContext);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const { t, i18n } = useTranslation();
  const campaignTitle = campaign?.title || `${t("campaign.journal.untitled")} #${campaignId}`;
  const campaignTheme = String(campaign?.theme || "").trim();
  const assetBase = useMemo(() => API_URL.replace(/\/api\/?$/, ""), []);
  const avatarSrc = useMemo(() => {
    const path = user?.avatarUrl;
    if (!path) return defaultAvatar;
    if (path.startsWith("http")) return path;
    if (path.startsWith("/")) return `${assetBase}${path}`;
    return `${assetBase}/${path}`;
  }, [user?.avatarUrl, assetBase]);

  const changeLanguage = (language) => {
    i18n.changeLanguage(language);
    localStorage.setItem("lang", language);
  };

  return (
    <header className="cp-banner cp-live-header">
      <Link to="/dashboard" className="cp-campaign-mark" aria-label={`${t("campaign.header.openCampaigns")}: ${campaignTitle}`}>
        <span>{t("campaign.header.label")}</span>
        <strong>{campaignTitle}</strong>
        {campaignTheme && <small>{campaignTheme}</small>}
      </Link>

      <Link to="/dashboard" className="cp-brand cp-live-brand" aria-label={t("campaign.header.openCampaigns")}>
        <span>StoryForge</span>
        <small>{t("campaign.header.tagline")}</small>
      </Link>

      <div className="cp-session">
        <a className="cp-session-icon cp-session-die" href="#campaign-dice-launcher" aria-label={t("campaign.header.diceLauncher")} title={t("campaign.header.diceLauncher")}>
          <Icon name="die" />
        </a>

        {isAuthenticated && (
          <button
            className="cp-session-icon cp-session-team cp-session-trigger"
            type="button"
            aria-label={t("campaign.header.openFriends")}
            aria-expanded={friendsOpen}
            onClick={() => setFriendsOpen((open) => !open)}
          >
            <Icon name="people" />
          </button>
        )}

        {isAuthenticated ? (
          <div
            className="profile-wrapper cp-live-profile-wrapper"
            onMouseEnter={() => setFriendsOpen(true)}
            onMouseLeave={() => setFriendsOpen(false)}
          >
            <Link to="/profile" className="cp-profile cp-live-profile" aria-label={t("nav.myProfile")}>
              <img src={avatarSrc} alt="" className="cp-avatar cp-live-avatar" />
              <span className="cp-profile-copy">
                <strong>{user?.username || user?.name || t("nav.myProfile")}</strong>
                <small>{isMj ? t("campaign.header.gm") : t("campaign.header.player")}</small>
              </span>
              <Icon name="chevron" />
            </Link>
            <RightSidebar open={friendsOpen} setOpen={setFriendsOpen} />
          </div>
        ) : (
          <Link className="nav-link cp-live-login" to="/login">{t("nav.login")}</Link>
        )}

        <div className="lang-switcher cp-live-language" aria-label={t("campaign.header.language")}>
          <button type="button" className={`lang-btn ${i18n.language === "fr" ? "active" : ""}`} onClick={() => changeLanguage("fr")} title="Français">
            <img src="https://flagcdn.com/w20/fr.png" alt="Français" width="20" />
          </button>
          <button type="button" className={`lang-btn ${i18n.language === "en" ? "active" : ""}`} onClick={() => changeLanguage("en")} title="English">
            <img src="https://flagcdn.com/w20/gb.png" alt="English" width="20" />
          </button>
        </div>
      </div>
    </header>
  );
}
