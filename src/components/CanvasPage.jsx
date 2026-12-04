import WebtoonPanel from "./WebtoonPanel";
import Balloon from "./Balloon";
import ShapeItem from "./ShapeItem";
import { PAGE_WIDTH, PAGE_HEIGHT } from "../constants";

function CanvasPage({
  activePage,
  pageRefs,
  zoom,
  selected,
  setSelected,
  onMouseMove,
  stopAction,
  startPanelMove,
  startPanelResize,
  startBalloonMove,
  startBalloonResize,
  startShapeMove,
  startShapeResize,
  handleTouchStart,
  handleTouchMove,
  handleTouchEnd,
  drawingTool,
  startDrawing,
  continueDrawing,
  stopDrawing,
}) {
  if (!activePage) return null;

  const panelShapes = (panel) =>
    (activePage.shapes || [])
      .filter((shape) => shape.panelId === panel.id)
      .map((shape) => ({
        ...shape,
        renderX: shape.x - panel.x,
        renderY: shape.y - panel.y,
      }));

  const freeShapes = (activePage.shapes || []).filter(
    (shape) => !shape.panelId
  );

  const drawings = activePage.drawings || [];
  const makePath = (points = []) => {
    if (!points.length) return "";
    if (points.length === 1) {
      const p = points[0];
      return `M ${p.x} ${p.y} L ${p.x + 0.01} ${p.y + 0.01}`;
    }
    return points.map((p, index) => `${index === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  };

  return (
    <div
      className="zoom-stage"
      style={{
        width: PAGE_WIDTH * zoom,
        height: PAGE_HEIGHT * zoom,
      }}
    >
      <div
        className="webtoon-page"
        ref={(el) => {
          pageRefs.current[activePage.id] = el;
        }}
        style={{
          transform: `scale(${zoom})`,
        }}
        onPointerMove={(e) => {
          onMouseMove(e);
          continueDrawing(e);
        }}
        onPointerUp={() => {
          stopAction();
          stopDrawing();
        }}
        onPointerLeave={stopAction}
        onPointerDownCapture={(e) => {
          // 그리기 도구가 켜져 있으면 자식 요소(칸/말풍선)의 이동 이벤트보다
          // 먼저 입력을 가로채서 그리기만 실행합니다.
          if (drawingTool === "pen" || drawingTool === "eraser") {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.setPointerCapture?.(e.pointerId);
            startDrawing(e);
          }
        }}
        onPointerDown={(e) => {
          // 펜/지우개가 꺼져 있을 때는 기존 선택/편집 동작을 유지합니다.
          if (!drawingTool) setSelected(null);
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="page-size-label">
          {PAGE_WIDTH} × {PAGE_HEIGHT} px
        </div>

        {activePage.panels.map((panel, index) => {
          const isPanelSelected =
            selected?.type === "panel" &&
            selected?.pageId === activePage.id &&
            selected?.itemId === panel.id;

          return (
            <WebtoonPanel
              key={panel.id}
              panel={panel}
              index={index}
              isSelected={isPanelSelected}
              startPanelMove={startPanelMove}
              startPanelResize={startPanelResize}
            >
              {panelShapes(panel).map((shape) => {
                const isShapeSelected =
                  selected?.type === "shape" &&
                  selected?.pageId === activePage.id &&
                  selected?.itemId === shape.id;

                return (
                  <ShapeItem
                    key={shape.id}
                    shape={shape}
                    isSelected={isShapeSelected}
                    startShapeMove={startShapeMove}
                    startShapeResize={startShapeResize}
                  />
                );
              })}
            </WebtoonPanel>
          );
        })}

        {freeShapes.map((shape) => {
          const isShapeSelected =
            selected?.type === "shape" &&
            selected?.pageId === activePage.id &&
            selected?.itemId === shape.id;

          return (
            <ShapeItem
              key={shape.id}
              shape={shape}
              isSelected={isShapeSelected}
              startShapeMove={startShapeMove}
              startShapeResize={startShapeResize}
            />
          );
        })}

        {activePage.balloons.map((balloon) => {
          const isSelected =
            selected?.type === "balloon" &&
            selected?.pageId === activePage.id &&
            selected?.itemId === balloon.id;

          return (
            <Balloon
              key={balloon.id}
              balloon={balloon}
              allBalloons={activePage.balloons}
              isSelected={isSelected}
              startBalloonMove={startBalloonMove}
              startBalloonResize={startBalloonResize}
              showText={false}
            />
          );
        })}

        <div className="balloon-text-top-layer">
          {activePage.balloons.map((balloon) => (
            <div
              key={`text-${balloon.id}`}
              className="balloon-text-only"
              style={{
                left: balloon.x,
                top: balloon.y,
                width: balloon.width,
                height: balloon.height,
              }}
            >
              {balloon.text}
            </div>
          ))}
        </div>

        <svg
          className="drawing-overlay"
          width={PAGE_WIDTH}
          height={PAGE_HEIGHT}
          viewBox={`0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}`}
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            {drawings.map((stroke) =>
              (stroke.erasures || []).length > 0 ? (
                <mask
                  key={`mask-${stroke.id}`}
                  id={`drawing-mask-${stroke.id}`}
                  maskUnits="userSpaceOnUse"
                  x="0"
                  y="0"
                  width={PAGE_WIDTH}
                  height={PAGE_HEIGHT}
                >
                  <rect x="0" y="0" width={PAGE_WIDTH} height={PAGE_HEIGHT} fill="white" />
                  {(stroke.erasures || []).map((erasure) => (
                    <path
                      key={erasure.id}
                      d={makePath(erasure.points)}
                      fill="none"
                      stroke="black"
                      strokeWidth={erasure.width}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                </mask>
              ) : null
            )}
          </defs>
          {drawings.map((stroke) => (
            <path
              key={stroke.id}
              d={makePath(stroke.points)}
              fill="none"
              stroke={stroke.color}
              strokeWidth={stroke.width}
              strokeLinecap="round"
              strokeLinejoin="round"
              mask={(stroke.erasures || []).length ? `url(#drawing-mask-${stroke.id})` : undefined}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}

export default CanvasPage;