// src/pages/map/CampaignMapPage.jsx
import { useNavigate, useOutletContext } from "react-router-dom";
import { useContext, useEffect, useMemo, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { API_URL } from "../../config";
import { AuthContext } from "../../context/AuthContextObject";
import "../../CSS/MapPage.css";

import ZoneZoomOverlay from "../../components/ZoneZoomOverlay";
import MapCanvas from "./components/MapCanvas";
import MapCreateLocationPanel from "./components/MapCreateLocationPanel";
import MapDeleteLocationPanel from "./components/MapDeleteLocationPanel";
import MapContextMenu from "./components/MapContextMenu.jsx";
import { makeResolveUrl } from "./utils/resolveUrl";
import { useCampaignMapData } from "./hooks/useCampaignMapData";
import { useZoneEditor } from "./hooks/useZoneEditor";

function MapPageWrapper({ children, title }) {
  return (
    <div className="map-page">
      <h1 className="map-title">{title}</h1>
      {children}
    </div>
  );
}

export default function CampaignMapPage() {
  const outlet = useOutletContext() || {};
  const campaignId = outlet?.campaignId ? String(outlet.campaignId) : null;
  const isMjInThisCampaign = !!outlet?.isMjInThisCampaign;
  const { t } = useTranslation();
  const navigate = useNavigate();

  const { token } = useContext(AuthContext);

  const [isEditing, setIsEditing] = useState(false);
  const [panel, setPanel] = useState(null);
  const [zoomZone, setZoomZone] = useState(null);
  const [draggedCharacter, setDraggedCharacter] = useState(null);
  const [contextMenu, setContextMenu] = useState(null);

  const resolveUrl = useMemo(() => makeResolveUrl(API_URL), []);

  const {
    maps, selectedMap, selectedMapId, setSelectedMapId,
    loadingMap, error, setError,
    locations, loadingLocations, selectedLocationId, setSelectedLocationId,
    zones, setZones, loadingZones,
    refreshLocations, refreshZones,
    createLocation, deleteLocationToTrash,
    moveCharacterToZone,
  } = useCampaignMapData({ token, campaignId });

  const img = resolveUrl(selectedMap?.imagePath);

  useEffect(() => {
    if (!isMjInThisCampaign) {
      setIsEditing(false);
      setPanel(null);
    }
  }, [isMjInThisCampaign]);

  const { activeZoneId, onZonePointerDown, onZonePointerMove, onZonePointerUp } = useZoneEditor({
    token, isEditing, isMjInThisCampaign, zones, setZones, setError,
  });

  useEffect(() => {
    const onTrashChanged = () => {
      refreshLocations();
      refreshZones();
    };
    window.addEventListener("trash:changed", onTrashChanged);
    return () => window.removeEventListener("trash:changed", onTrashChanged);
  }, [refreshLocations, refreshZones]);

  const openZoneZoom = useCallback((z) => {
    if (!img || isEditing || draggedCharacter) return;
    setZoomZone(z);
  }, [img, isEditing, draggedCharacter]);

  const closeZoneZoom = useCallback(async () => {
    setZoomZone(null);
    await refreshZones();
  }, [refreshZones]);

  const openMapContextMenu = useCallback(({ clientX, clientY, zoneId }) => {
    const zone = zoneId ? zones.find((item) => String(item.id) === String(zoneId)) || null : null;
    setContextMenu({ x: clientX, y: clientY, zone });
  }, [zones]);

  const closeContextMenu = useCallback(() => setContextMenu(null), []);

  const contextActions = useMemo(() => {
    if (!contextMenu) return [];
    if (contextMenu.zone) {
      return [
        { id: "open-zone", label: t("map.context.openZone"), onSelect: () => openZoneZoom(contextMenu.zone) },
        { id: "edit-zones", label: t("map.context.editZones"), onSelect: () => setIsEditing(true) },
      ];
    }
    return [
      { id: "create-location", label: t("map.context.createLocation"), onSelect: () => setPanel("create") },
      { id: "edit-zones", label: t("map.context.editZones"), onSelect: () => setIsEditing(true) },
      { id: "campaign-settings", label: t("map.context.campaignSettings"), onSelect: () => navigate(`/campaigns/${encodeURIComponent(campaignId)}/settings`) },
    ];
  }, [contextMenu, t, openZoneZoom, navigate, campaignId]);

  const handleCharacterDragStart = useCallback((character, fromZone) => {
    setDraggedCharacter({ id: character?.id, fromZoneId: fromZone?.id ?? null });
  }, []);

  const handleCharacterDropOnZone = useCallback(async (targetZone) => {
    if (!draggedCharacter?.id) return;
    if (!targetZone?.id || String(targetZone.id) === String(draggedCharacter.fromZoneId)) {
      setDraggedCharacter(null);
      return;
    }
    try {
      await moveCharacterToZone(draggedCharacter.id, targetZone);
    } catch (e) {
      setError(e?.message || t("common.error"));
    } finally {
      setDraggedCharacter(null);
    }
  }, [draggedCharacter, moveCharacterToZone, setError, t]);

  if (!campaignId) return <MapPageWrapper title={t("map.title")}><div className="map-empty">{t("map.noCampaign")}</div></MapPageWrapper>;
  if (loadingMap) return <MapPageWrapper title={t("map.title")}><div className="map-empty">{t("map.loading")}</div></MapPageWrapper>;
  if (error) return <MapPageWrapper title={t("map.title")}><div className="map-empty">{error}</div></MapPageWrapper>;
  if (!selectedMap) return <MapPageWrapper title={t("map.title")}><div className="map-empty">{t("map.noMap")}</div></MapPageWrapper>;

  return (
    <div className="map-page">
      <div className="map-header">
        <h1 className="map-title">
          {selectedMap?.name ? `${t("map.title")} : ${selectedMap.name}` : t("map.title")}
        </h1>

        {Array.isArray(maps) && maps.length > 0 && (
          <div className="map-switcher">
            {maps.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`map-tab ${String(m.id) === String(selectedMapId) ? "active" : ""}`}
                onClick={() => setSelectedMapId(m.id)}
              >
                {m.name}
              </button>
            ))}
          </div>
        )}

        {isMjInThisCampaign && (
          <div className="map-actions">
            <button
              type="button"
              className="map-edit-btn"
              onClick={() => setPanel((p) => (p === "create" ? null : "create"))}
            >
              {t("map.createLocation")}
            </button>

            <button
              type="button"
              className="map-edit-btn"
              onClick={() => setPanel((p) => (p === "delete" ? null : "delete"))}
              disabled={loadingLocations}
            >
              {t("map.delete")}
            </button>

            <button
              type="button"
              className={`map-edit-btn ${isEditing ? "active" : ""}`}
              onClick={() => setIsEditing((v) => !v)}
              disabled={!img}
              title={!img ? t("map.noImage") : undefined}
            >
              {isEditing ? t("map.exitEdit") : t("map.edit")}
            </button>
          </div>
        )}
      </div>

      {isMjInThisCampaign && panel === "create" && (
        <MapCreateLocationPanel
          onClose={() => setPanel(null)}
          onSubmit={async (name, description) => {
            setError("");
            const clean = String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
            const exists = (Array.isArray(locations) ? locations : []).some(
              (l) => String(l?.name || "").trim().toLowerCase().replace(/\s+/g, " ") === clean
            );

            if (!clean) { setError(t("map.locationName") + " " + t("common.error")); return; }
            if (exists) { setError(t("map.locationExists")); return; }

            await createLocation({ name, description });
            await refreshLocations();
            await refreshZones();
            setPanel(null);
          }}
        />
      )}

      {isMjInThisCampaign && panel === "delete" && (
        <MapDeleteLocationPanel
          locations={locations}
          selectedLocationId={selectedLocationId}
          setSelectedLocationId={setSelectedLocationId}
          loadingLocations={loadingLocations}
          onClose={() => setPanel(null)}
          onDelete={async (locationId) => {
            setError("");
            await deleteLocationToTrash(locationId);
            setZones((prev) =>
              (Array.isArray(prev) ? prev : []).filter((z) => {
                const zLocId = z?.locationId ?? z?.location_id ?? z?.location?.id;
                return String(zLocId) !== String(locationId);
              })
            );
            await refreshLocations();
            setPanel(null);
          }}
        />
      )}

      {!img ? (
        <div className="map-empty">{t("map.noImage")}</div>
      ) : (
        <MapCanvas
          img={img}
          mapName={selectedMap?.name}
          zones={zones}
          loadingZones={loadingZones}
          isEditing={isEditing}
          isMjInThisCampaign={isMjInThisCampaign}
          activeZoneId={activeZoneId}
          resolveUrl={resolveUrl}
          onZonePointerDown={onZonePointerDown}
          onZonePointerMove={onZonePointerMove}
          onZonePointerUp={onZonePointerUp}
          onZoneOpen={openZoneZoom}
          onMapContextMenu={openMapContextMenu}
          onCharacterDragStart={handleCharacterDragStart}
          onCharacterDropOnZone={handleCharacterDropOnZone}
        />
      )}

      {contextMenu && isMjInThisCampaign && !isEditing && (
        <MapContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          label={contextMenu.zone?.name || contextMenu.zone?.locationName || t("map.context.title")}
          actions={contextActions}
          onClose={closeContextMenu}
        />
      )}

      {zoomZone && img && (
        <ZoneZoomOverlay
          img={img}
          zone={zoomZone}
          token={token}
          resolveUrl={resolveUrl}
          onClose={closeZoneZoom}
        />
      )}
    </div>
  );
}
