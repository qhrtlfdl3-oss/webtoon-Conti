function ShapeItem({ shape, isSelected, startShapeMove, startShapeResize }) {
  const commonStyle = {
    position: "absolute",
   left: `${shape.renderX ?? shape.x}px`,
   top: `${shape.renderY ?? shape.y}px`,
    width: `${shape.width}px`,
    height: `${shape.height}px`,
    transform: "translate(-50%, -50%)",
    border: `${shape.strokeWidth}px solid ${shape.color}`,
    background: shape.fillColor || shape.color,
    pointerEvents: "auto",
    zIndex: 1,
  };

if (shape.type === "character") {
  return (
    <div
      className={`shape-item character-shape ${isSelected ? "selected" : ""}`}
      style={commonStyle}
      onPointerDown={(e) => startShapeMove(e, shape)}
    >
      <div
        className="character-silhouette"
        style={{ "--character-color": shape.color }}
      >
        <div className="character-head">
          <span
            style={{
              color: shape.textColor || "#ffffff",
            }}
          >
            {shape.label}
          </span>
        </div>

        <div className="character-body" />
      </div>

      {isSelected && (
        <>
          <div
            className="shape-corner top-left"
            onPointerDown={(e) => startShapeResize(e, shape, "top-left")}
          />
          <div
            className="shape-corner top-right"
            onPointerDown={(e) => startShapeResize(e, shape, "top-right")}
          />
          <div
            className="shape-corner bottom-left"
            onPointerDown={(e) => startShapeResize(e, shape, "bottom-left")}
          />
          <div
            className="shape-corner bottom-right"
            onPointerDown={(e) => startShapeResize(e, shape, "bottom-right")}
          />
        </>
      )}
    </div>
  );
}

  return (
    <div
      className={`shape-item ${isSelected ? "selected" : ""}`}
      style={{
        ...commonStyle,
        borderRadius: shape.type === "circle" ? "50%" : "0",
      }}
      onPointerDown={(e) => startShapeMove(e, shape)}
    >
      {shape.label && (
        <div
  className="shape-label"
  style={{
    color: shape.textColor || "#ffffff",
  }}
>
  {shape.label}
</div>
      )}

      {isSelected && (
        <>
          <div
            className="shape-corner top-left"
            onPointerDown={(e) => startShapeResize(e, shape, "top-left")}
          />
          <div
            className="shape-corner top-right"
            onPointerDown={(e) => startShapeResize(e, shape, "top-right")}
          />
          <div
            className="shape-corner bottom-left"
            onPointerDown={(e) => startShapeResize(e, shape, "bottom-left")}
          />
          <div
            className="shape-corner bottom-right"
            onPointerDown={(e) => startShapeResize(e, shape, "bottom-right")}
          />
        </>
      )}
    </div>
  );
}

export default ShapeItem;