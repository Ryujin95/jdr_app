import { useTranslation } from "react-i18next";

function participantCount(campaign) {
  const value = campaign?.membersCount ?? campaign?.memberCount ?? campaign?.participantsCount;
  if (value === null || value === undefined || value === "") return null;

  const count = Number(value);
  return Number.isFinite(count) && count >= 0 ? count : null;
}

export default function CampaignJournal({ campaign, campaignId }) {
  const { t } = useTranslation();
  const title = campaign?.title || `${t("campaign.journal.untitled")} #${campaignId}`;
  const theme = String(campaign?.theme || "").trim();
  const members = participantCount(campaign);
  const joinCode = String(campaign?.joinCode || "").trim();

  return (
    <aside className="cp-journal" aria-label={t("campaign.journal.title")}>
      <div className="cp-rings" aria-hidden="true">{Array.from({ length: 10 }, (_, index) => <i key={index} />)}</div>
      <div className="cp-paper cp-live-journal">
        <div className="cp-journal-title">
          <div className="cp-wolf" aria-hidden="true">SF</div>
          <h2>{t("campaign.journal.title")}</h2>
        </div>
        <p className="cp-live-campaign-title">{title}</p>
        <dl className="cp-journal-meta cp-live-journal-meta">
          {theme && <div><dt>{t("campaign.journal.theme")}</dt><dd>{theme}</dd></div>}
          {members !== null && <div><dt>{t("campaign.journal.participants")}</dt><dd>{members}</dd></div>}
          <div><dt>{t("campaign.code")}</dt><dd>{joinCode || "—"}</dd></div>
        </dl>
      </div>
    </aside>
  );
}
