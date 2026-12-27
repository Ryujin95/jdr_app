import { useCallback, useContext, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../context/AuthContextObject.js";
import { useNotification } from "../context/useNotification.js";
import {
  apiDeleteCampaign,
  apiGetCampaignMembers,
  apiLeaveCampaign,
  apiTransferCampaignMj,
} from "../api/api.jsx";
import CampaignMapCreatePage from "./CampaignCreateMapPage.jsx";
import "../prototypes/cyberpunk/cyberpunk.css";

export default function CampaignSettingsPage() {
  const { campaignId, campaign, isMjInThisCampaign, onCampaignRoleChange } = useOutletContext() || {};
  const { token, user } = useContext(AuthContext);
  const { addNotification } = useNotification();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadTransferCandidates = useCallback(async () => {
    if (!token || !campaignId || !isMjInThisCampaign) return;
    setError("");
    setLoadingMembers(true);
    try {
      const allMembers = await apiGetCampaignMembers(token, campaignId);
      const candidates = (Array.isArray(allMembers) ? allMembers : []).filter((member) => {
        const memberId = member?.id ?? member?.userId;
        if (memberId == null || String(memberId) === String(user?.id)) return false;
        return String(member?.role || "").toLowerCase() !== "mj";
      });
      setMembers(candidates);
      setSelectedUserId(String(candidates[0]?.id ?? candidates[0]?.userId ?? ""));
      if (candidates.length === 0) setError(t("campaign.transfer.noPlayers"));
    } catch (requestError) {
      setError(requestError?.message || t("campaign.transfer.error"));
    } finally {
      setLoadingMembers(false);
    }
  }, [token, campaignId, isMjInThisCampaign, user?.id, t]);

  const deleteCampaign = async () => {
    if (!token || !campaignId || saving) return;
    if (!window.confirm(t("campaign.deleteConfirm"))) return;
    setSaving(true);
    setError("");
    try {
      await apiDeleteCampaign(token, campaignId);
      if (String(localStorage.getItem("activeCampaignId")) === String(campaignId)) {
        localStorage.removeItem("activeCampaignId");
        localStorage.removeItem("activeCampaignRole");
      }
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError?.message || t("common.error"));
    } finally {
      setSaving(false);
    }
  };

  const leaveCampaign = async () => {
    if (!token || !campaignId || saving) return;
    if (!window.confirm(t("campaign.leaveConfirm"))) return;
    setSaving(true);
    setError("");
    try {
      await apiLeaveCampaign(token, campaignId);
      if (String(localStorage.getItem("activeCampaignId")) === String(campaignId)) {
        localStorage.removeItem("activeCampaignId");
        localStorage.removeItem("activeCampaignRole");
      }
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError?.message || t("campaign.leaveError"));
    } finally {
      setSaving(false);
    }
  };

  const transferCampaign = async () => {
    if (!token || !campaignId || !selectedUserId || saving) return;
    const selectedMember = members.find((member) => String(member?.id ?? member?.userId) === selectedUserId);
    const memberName = selectedMember?.username || selectedMember?.name || selectedMember?.email || t("campaign.transfer.player");
    if (!window.confirm(`${t("campaign.transfer.hint")} ${memberName} ?`)) return;
    setSaving(true);
    setError("");
    try {
      await apiTransferCampaignMj(token, campaignId, Number(selectedUserId));
      onCampaignRoleChange?.("Player");
      addNotification({ type: "success", message: t("campaign.transfer.success") });
    } catch (requestError) {
      setError(requestError?.message || t("campaign.transfer.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cp-settings-page">
      <header className="cp-settings-heading">
        <span>{t("campaign.settings.eyebrow")}</span>
        <h1>{t("campaign.settings.title")}</h1>
        <p>{campaign?.title || `${t("campaign.journal.untitled")} #${campaignId}`}</p>
      </header>

      {error && <p className="cp-settings-error" role="alert">{error}</p>}

      <section className="cp-settings-section" aria-labelledby="campaign-membership-heading">
        <div className="cp-settings-section-heading">
          <div>
            <span>{t("campaign.settings.membershipEyebrow")}</span>
            <h2 id="campaign-membership-heading">{t("campaign.settings.membershipTitle")}</h2>
          </div>
        </div>
        <div className="cp-settings-actions">
          <div className="cp-settings-action">
            <div>
              <h3>{t("campaign.settings.inviteCodeTitle")}</h3>
              <p>{t("campaign.settings.inviteCodeDescription")}</p>
            </div>
            <code className="cp-settings-invite-code">{campaign?.joinCode || "—"}</code>
          </div>
          {!isMjInThisCampaign && <div className="cp-settings-action cp-settings-action--danger">
            <div>
              <h3>{t("campaign.settings.leaveTitle")}</h3>
              <p>{t("campaign.settings.leaveDescription")}</p>
            </div>
            <button type="button" className="cp-settings-button cp-settings-button--danger" onClick={leaveCampaign} disabled={saving}>
              {saving ? t("campaign.settings.leaving") : t("campaign.settings.leaveButton")}
            </button>
          </div>}
        </div>
      </section>

      {isMjInThisCampaign && <section className="cp-settings-section" aria-labelledby="campaign-access-heading">
        <div className="cp-settings-section-heading">
          <div>
            <span>{t("campaign.settings.campaignEyebrow")}</span>
            <h2 id="campaign-access-heading">{t("campaign.settings.campaignTitle")}</h2>
          </div>
        </div>
        <div className="cp-settings-actions">
          <div className="cp-settings-action">
            <div>
              <h3>{t("campaign.transfer.title")}</h3>
              <p>{t("campaign.settings.transferDescription")}</p>
            </div>
            <div className="cp-settings-transfer-controls">
              <button type="button" className="cp-settings-button" onClick={loadTransferCandidates} disabled={loadingMembers || saving}>
                {loadingMembers ? t("common.loading") : t("campaign.settings.loadPlayers")}
              </button>
              {members.length > 0 && (
                <>
                  <label className="cp-settings-select-label" htmlFor="campaign-transfer-target">{t("campaign.settings.transferTarget")}</label>
                  <select id="campaign-transfer-target" value={selectedUserId} onChange={(event) => setSelectedUserId(event.target.value)} disabled={saving}>
                    {members.map((member) => {
                      const memberId = String(member.id ?? member.userId);
                      return <option key={memberId} value={memberId}>{member.username || member.name || member.email || `#${memberId}`}</option>;
                    })}
                  </select>
                  <button type="button" className="cp-settings-button" onClick={transferCampaign} disabled={saving || !selectedUserId}>
                    {saving ? t("campaign.transfer.loading") : t("campaign.transferMj")}
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="cp-settings-action cp-settings-action--danger">
            <div>
              <h3>{t("campaign.settings.deletePermanentTitle")}</h3>
              <p>{t("campaign.settings.deletePermanentDescription")}</p>
            </div>
            <button type="button" className="cp-settings-button cp-settings-button--danger" onClick={deleteCampaign} disabled={saving}>
              {saving ? t("campaign.deleting") : t("campaign.delete")}
            </button>
          </div>
        </div>
      </section>}

      {isMjInThisCampaign && <section className="cp-settings-section" aria-labelledby="campaign-maps-heading">
        <div className="cp-settings-section-heading">
          <div>
            <span>{t("campaign.settings.mapsEyebrow")}</span>
            <h2 id="campaign-maps-heading">{t("campaign.settings.mapsTitle")}</h2>
          </div>
        </div>
        <CampaignMapCreatePage />
      </section>}
    </div>
  );
}
