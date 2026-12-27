import CampaignNavigation from "./CampaignNavigation.jsx";
import CampaignJournal from "./CampaignJournal.jsx";
import CampaignHeader from "./CampaignHeader.jsx";
import { resolveCampaignTheme } from "../themes/campaignThemeRegistry.js";
import "../../../prototypes/cyberpunk/cyberpunk.css";

export default function CampaignShell({ campaign, campaignId, isMj, children }) {
  const title = campaign?.title || `Campagne #${campaignId}`;
  const theme = resolveCampaignTheme(campaign?.theme);

  return (
    <div className="cp-live-campaign" data-campaign-theme={theme.id}>
      <CampaignHeader campaign={campaign} campaignId={campaignId} isMj={isMj} />
      <div className="cp-stage cp-live-frame" data-campaign-theme={theme.id}>
        <main className="cp-scene">
          <CampaignJournal campaign={campaign} campaignId={campaignId} />
          <div className="cp-live-terminal-placeholder" aria-hidden="true" />
          <CampaignNavigation campaignId={campaignId} isMj={isMj} />
        </main>
      </div>
      <div className="cp-live-route">
        <section className="cp-terminal cp-live-route-content" aria-label={title}>
          {children}
        </section>
      </div>
    </div>
  );
}
