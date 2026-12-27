// src/pages/map/components/MapCanvas.jsx
import { useRef } from "react";
import { toNum } from "../utils/mapMath";

export default function MapCanvas({
  img,
  mapName,
  zones,
  loadingZones,
  isEditing,
  isMjInThisCampaign,
  activeZoneId,
  resolveUrl,
  onZonePointerDown,
  onZonePointerMove,
  onZonePointerUp,
  onZoneOpen,
  onCharacterDragStart,
  onCharacterDropOnZone,
  onMapContextMenu,
}) {
  const longPressRef = useRef(null);
  const pointerStartRef = useRef(null);

  const clearLongPress = () => {
    if (longPressRef.current) window.clearTimeout(longPressRef.current);
    longPressRef.current = null;
    pointerStartRef.current = null;
  };

  const handlePointerDown = (event) => {
    if (event.pointerType !== "touch" || !isMjInThisCampaign || isEditing) return;
    pointerStartRef.current = { x: event.clientX, y: event.clientY, target: event.target };
    longPressRef.current = window.setTimeout(() => {
      const zoneElement = pointerStartRef.current?.target?.closest?.("[data-zone-id]");
      onMapContextMenu?.({
        clientX: event.clientX,
        clientY: event.clientY,
        zoneId: zoneElement?.dataset.zoneId || null,
      });
      longPressRef.current = null;
    }, 550);
  };

  const handlePointerMove = (event) => {
    const start = pointerStartRef.current;
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) clearLongPress();
    onZonePointerMove?.(event);
  };

  const handleContextMenu = (event) => {
    if (!isMjInThisCampaign || isEditing) return;
    event.preventDefault();
    const zoneElement = event.target.closest?.("[data-zone-id]");
    onMapContextMenu?.({
      clientX: event.clientX,
      clientY: event.clientY,
      zoneId: zoneElement?.dataset.zoneId || null,
    });
  };

  return (
    <div
      className={`map-container map-container--relative${isEditing && isMjInThisCampaign ? " editing" : ""}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(event) => { clearLongPress(); onZonePointerUp?.(event); }}
      onPointerCancel={(event) => { clearLongPress(); onZonePointerUp?.(event); }}
      onContextMenu={handleContextMenu}
    >
      <img src={img} alt={mapName || "Carte"} className="map-image" draggable={false} />

      {!loadingZones && (Array.isArray(zones) ? zones : []).map((z) => {
        const top = toNum(z.topPercent ?? z.top_percent);
        const left = toNum(z.leftPercent ?? z.left_percent);
        const width = toNum(z.widthPercent ?? z.width_percent);
        const height = toNum(z.heightPercent ?? z.height_percent);

        if (![top, left, width, height].every((n) => Number.isFinite(n))) return null;

        const chars = z?.characters ?? z?.personnages ?? z?.persons ?? z?.members ?? z?.zoneCharacters ?? z?.zone_characters ?? [];
        const list = Array.isArray(chars) ? chars : [];

        return (
          <div
            key={z.id}
            data-zone-id={String(z.id)}
            className={`map-zone${activeZoneId === z.id ? " active" : ""}`}
            style={{
              top: `${top}%`,
              left: `${left}%`,
              width: `${width}%`,
              height: `${height}%`,
              cursor: isEditing && isMjInThisCampaign ? "grab" : "pointer",
            }}
            onPointerDown={(e) => isMjInThisCampaign ? onZonePointerDown?.(e, z, "move") : undefined}
            onClick={() => onZoneOpen?.(z)}
            onDragOver={(e) => {
              if (!isMjInThisCampaign || isEditing) return;
              e.preventDefault();
            }}
            onDrop={(e) => {
              if (!isMjInThisCampaign || isEditing) return;
              e.preventDefault();
              e.stopPropagation();
              onCharacterDropOnZone?.(z);
            }}
            role="button"
            tabIndex={0}
          >
            {!isEditing && list.length > 0 && (
              <div className="map-zone-characters">
                {list.map((c) => {
                  const nickname = String(c?.nickname ?? c?.surnom ?? c?.name ?? "").trim();
                  const avatar = resolveUrl(c?.avatarUrl ?? c?.avatar_url ?? c?.avatarPath ?? c?.avatar_path ?? c?.avatar);

                  return (
                    <div
                      key={c.id ?? `${nickname}-${String(avatar)}`}
                      className="map-zone-character-card"
                      draggable={isMjInThisCampaign}
                      onDragStart={(e) => {
                        e.stopPropagation();
                        onCharacterDragStart?.(c, z);
                      }}
                    >
                      {avatar && <img className="map-zone-character-avatar" src={avatar} alt={nickname || "avatar"} draggable={false} />}
                      {nickname && <div className="map-zone-character-nickname">{nickname}</div>}
                    </div>
                  );
                })}
              </div>
            )}

            {isEditing && isMjInThisCampaign && (
              <span className="map-zone-handle" onPointerDown={(e) => onZonePointerDown?.(e, z, "se")} />
            )}
          </div>
        );
      })}
    </div>
  );
}
