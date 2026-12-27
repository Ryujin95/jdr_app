// src/pages/CampaignPage.jsx
import { Outlet, useParams, useLocation } from "react-router-dom";
import { useContext, useEffect, useMemo, useState } from "react";
import "../CSS/CampaignPage.css";
import { AuthContext } from "../context/AuthContextObject";
import TrashPanel from "../components/TrashPanel";
import { apiGetCampaign } from "../api/api";
import Dice3D from "../components/Dice3D.jsx";
import CampaignShell from "../features/campaign/components/CampaignShell.jsx";

export default function CampaignPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const { token, user } = useContext(AuthContext);

  const [campaign, setCampaign] = useState(() => state?.campaign ?? null);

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

  return (
    <div className="campaign-workspace">
      <CampaignShell campaign={campaign} campaignId={id} isMj={isMjInThisCampaign}>
        <div className="campaign-live-content">
          <div className="campaign-top-actions-row" id="campaign-dice-launcher">
            <Dice3D campaignId={id} />
          </div>

          <section className="campaign-content">
            <Outlet context={{
              campaignId: id,
              isMjInThisCampaign,
              campaign,
              onCampaignRoleChange: (role) => setCampaign((current) => ({ ...(current || {}), role })),
            }} />
          </section>
        </div>
      </CampaignShell>

      <TrashPanel />

    </div>
  );
}
