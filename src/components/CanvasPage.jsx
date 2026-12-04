import { useEffect } from "react";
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
  // 포인터 캡처가 해제되거나 브라우저가 pointerup을 페이지에 전달하지
  // 못하는 경우에도 그리기 상태가 남지 않도록 전역 종료 이벤트를 감시합니다.
  useEffect(() => {
    const finishDrawing = () => stopDrawing();
    window.addEventListener("pointerup", finishDrawing, true);
    window.addEventListener("pointercancel", finishDrawing, true);
    window.addEventListener("blur", finishDrawing);
    return () => {
      window.removeEventListener("pointerup", finishDrawing, true);
      window.removeEventListener("pointercancel", finishDrawing, true);
      window.removeEventListener("blur", finishDrawing);
    };
  }, [stopDrawing]);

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

  const finishPointer = (e) => {
    stopAction();
    stopDrawing();
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // 이미 캡처가 해제된 경우는 무시합니다.
    }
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
          // 태블릿에서 한 손가락/펜 드래그를 브라우저 스크롤로 빼앗기지 않도록 합니다.
          touchAction: "none",
          userSelect: "none",
          WebkitUserSelect: "none",
          overscrollBehavior: "contain",
        }}
        onPointerMove={(e) => {
          onMouseMove(e);
          continueDrawing(e);
        }}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        onLostPointerCapture={() => stopDrawing()}
        onPointerLeave={stopAction}
        onPointerDownCapture={(e) => {
          if (drawingTool === "pen" || drawingTool === "eraser") {
            // 시작할 때만 buttons의 주 입력 비트로 실제 접촉을 확인합니다.
            // 이동 중 buttons 값은 기기별 편차가 있어 continueDrawing에서 재검사하지 않습니다.
            if (typeof e.buttons === "number" && (e.buttons & 1) !== 1) return;
            e.preventDefault();
            e.stopPropagation();
            try {
              e.currentTarget.setPointerCapture?.(e.pointerId);
            } catch {
              // 일부 브라우저/드라이버에서 캡처가 불가능해도 그리기는 계속 시도합니다.
            }
            startDrawing(e);
          }
        }}
        onPointerDown={(e) => {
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
