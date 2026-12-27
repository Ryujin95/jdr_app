import { useEffect, useRef } from "react";

export default function MapContextMenu({ x, y, label, actions, onClose }) {
  const menuRef = useRef(null);
  const left = Math.max(8, Math.min(Number(x) || 0, window.innerWidth - 232));
  const top = Math.max(8, Math.min(Number(y) || 0, window.innerHeight - 190));

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    const handlePointerDown = (event) => {
      if (!menuRef.current?.contains(event.target)) onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      className="campaign-map-context-menu"
      role="menu"
      aria-label={label}
      style={{ left: `${left}px`, top: `${top}px` }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <p className="campaign-map-context-title">{label}</p>
      {actions.map((action) => (
        <button
          key={action.id}
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            action.onSelect();
          }}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}
