// src/pages/CampaignPage.jsx
import { Outlet, useParams, useLocation, useNavigate } from "react-router-dom";
import { useContext, useEffect, useMemo, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import "../CSS/CampaignPage.css";
import { AuthContext } from "../context/AuthContextObject";
import { useNotification } from "../context/useNotification";
import TrashPanel from "../components/TrashPanel";
import { apiGetCampaign, apiDeleteCampaign, apiGetCampaignMembers, apiTransferCampaignMj } from "../api/api";
import Dice3D from "../components/Dice3D.jsx";
import CampaignShell from "../features/campaign/components/CampaignShell.jsx";

export default function CampaignPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const { token, user } = useContext(AuthContext);
  const { addNotification } = useNotification();
  const { t } = useTranslation();

  const [campaign, setCampaign] = useState(() => state?.campaign ?? null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [transferLoading, setTransferLoading] = useState(false);

  useEffect(() => {
    if (state?.campaign) setCampaign(state.campaign);
  }, [state]);

  const isAdmin = Array.isArray(user?.roles) && user.roles.includes("ROLE_ADMIN");

  useEffect(() => {
    if (!token || !id) return;
    const controller = new AbortController();

    (async () => {
      try {
        const fromShow = await apiGetCampaign(token, id, { signal: controller.signal });
        if (!fromShow?.id) return;
        setCampaign((prev) => ({
          ...(prev || {}),
          ...fromShow,
          role: fromShow?.role ?? null,
        }));
      } catch (e) {
        if (e?.name === "AbortError") return;
      }
    })();

    return () => controller.abort();
  }, [token, id]);

  const isMjInThisCampaign = useMemo(() => {
    if (isAdmin) return true;
    return campaign?.role === "MJ";
  }, [campaign, isAdmin]);

  useEffect(() => {
    if (!id) return;
    localStorage.setItem("activeCampaignId", String(id));
    localStorage.setItem("activeCampaignRole", isMjInThisCampaign ? "MJ" : "Player");
  }, [id, isMjInThisCampaign]);

  const handleDeleteCampaign = async () => {
    if (!token || !id || !isMjInThisCampaign || isDeleting) return;
    if (!window.confirm(t("campaign.deleteConfirm"))) return;

    setIsDeleting(true);
    try {
      await apiDeleteCampaign(token, id);
      if (String(localStorage.getItem("activeCampaignId")) === String(id)) {
        localStorage.removeItem("activeCampaignId");
        localStorage.removeItem("activeCampaignRole");
      }
      navigate("/dashboard", { replace: true });
    } catch (e) {
      addNotification({ type: "error", message: e?.message || t("common.error") });
    } finally {
      setIsDeleting(false);
    }
  };

  const openTransfer = useCallback(async () => {
    if (!token || !id || !isMjInThisCampaign) return;

    setTransferOpen(true);
    setMembersError("");
    setMembers([]);
    setSelectedUserId("");
    setMembersLoading(true);

    try {
      const list = await apiGetCampaignMembers(token, id);
      const candidates = (Array.isArray(list) ? list : []).filter((m) => {
        const uid = String(m?.id ?? m?.userId ?? "");
        if (!uid) return false;
        if (String(user?.id) && uid === String(user.id)) return false;
        if (String(m?.role || "").toLowerCase() === "mj") return false;
        return true;
      });

      setMembers(candidates);
      if (candidates.length > 0) {
        setSelectedUserId(String(candidates[0].id ?? candidates[0].userId));
      } else {
        setMembersError(t("campaign.transfer.noPlayers"));
      }
    } catch (e) {
      setMembersError(String(e?.message || t("campaign.transfer.error")));
    } finally {
      setMembersLoading(false);
    }
  }, [token, id, isMjInThisCampaign, user?.id, t]);

  const closeTransfer = useCallback(() => {
    if (transferLoading) return;
    setTransferOpen(false);
  }, [transferLoading]);

  const confirmTransfer = useCallback(async () => {
    if (!token || !id || !isMjInThisCampaign || !selectedUserId || transferLoading) return;

    const chosen = members.find((m) => String(m?.id ?? m?.userId) === String(selectedUserId));
    const chosenName = chosen?.username || chosen?.name || chosen?.email || "ce joueur";

    if (!window.confirm(`${t("campaign.transfer.hint")} ${chosenName} ?`)) return;

    setTransferLoading(true);
    try {
      await apiTransferCampaignMj(token, id, Number(selectedUserId));
      setCampaign((prev) => ({ ...(prev || {}), role: "Player" }));
      setTransferOpen(false);
      addNotification({ type: "success", message: t("campaign.transfer.success") });
    } catch (e) {
      addNotification({ type: "error", message: e?.message || t("campaign.transfer.error") });
    } finally {
      setTransferLoading(false);
    }
  }, [token, id, isMjInThisCampaign, selectedUserId, members, transferLoading, t, addNotification]);

  return (
    <div className="campaign-workspace">
      <CampaignShell campaign={campaign} campaignId={id} isMj={isMjInThisCampaign}>
        <div className="campaign-live-content">
          <div className="campaign-top-actions-row" id="campaign-dice-launcher">
            <Dice3D campaignId={id} />

            <div className="campaign-delete-button-container">
              {isMjInThisCampaign && (
                <>
                  <button
                    className="delete-campaign-button"
                    type="button"
                    onClick={handleDeleteCampaign}
                    disabled={isDeleting}
                  >
                    {isDeleting ? t("campaign.deleting") : t("campaign.delete")}
                  </button>

                  <button
                    type="button"
                    className="transfer-mj-button"
                    onClick={openTransfer}
                    disabled={membersLoading || transferLoading}
                  >
                    {t("campaign.transferMj")}
                  </button>
                </>
              )}
            </div>
          </div>

          <section className="campaign-content">
            <Outlet context={{ campaignId: id, isMjInThisCampaign, campaign }} />
          </section>
        </div>
      </CampaignShell>

      <TrashPanel />

      {transferOpen && (
        <div className="modal-overlay" onClick={closeTransfer}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">{t("campaign.transfer.title")}</div>

            {membersLoading && <div className="dash-state">{t("common.loading")}</div>}

            {!membersLoading && membersError && (
              <div className="create-error">{membersError}</div>
            )}

            {!membersLoading && !membersError && (
              <>
                <div className="modal-hint">{t("campaign.transfer.hint")}</div>

                <select
                  className="create-input"
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                >
                  {members.map((m) => {
                    const uid = String(m?.id ?? m?.userId);
                    const label = m?.username || m?.name || m?.email || `User #${uid}`;
                    return <option key={uid} value={uid}>{label}</option>;
                  })}
                </select>

                <div className="modal-actions">
                  <button type="button" className="modal-cancel" onClick={closeTransfer} disabled={transferLoading}>
                    {t("campaign.transfer.cancel")}
                  </button>
                  <button type="button" className="modal-confirm" onClick={confirmTransfer} disabled={transferLoading || !selectedUserId}>
                    {transferLoading ? t("campaign.transfer.loading") : t("campaign.transfer.submit")}
                  </button>
                </div>
              </>
            )}

            {!membersLoading && membersError && (
              <div className="modal-actions">
                <button type="button" className="modal-cancel" onClick={closeTransfer} disabled={transferLoading}>
                  {t("common.close")}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
