import { useState } from "react";

function Navigator({ zoom, setZoom }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="navigator-box small">
      <button
        className="navigator-toggle"
        onClick={() => setIsOpen(!isOpen)}
        title={isOpen ? "네비게이터 접기" : "네비게이터 펼치기"}
      >
        {isOpen ? "▴ 네비게이터" : "▾ 네비게이터"}
      </button>

      {isOpen && (
        <div className="zoom-row">
          <input
            type="range"
            min="20"
            max="150"
            value={zoom * 100}
            onChange={(e) => setZoom(Number(e.target.value) / 100)}
          />

          <span className="zoom-percent">{Math.round(zoom * 100)}</span>

          <button
            className="zoom-reset"
            onClick={() => setZoom(1)}
            title="100%로 되돌리기"
          >
            ◎
          </button>
        </div>
      )}
    </div>
  );
}

export default Navigator;
