import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import Sidebar from "./components/Sidebar";
import PageTabs from "./components/PageTabs";
import CanvasPage from "./components/CanvasPage";
import { PAGE_WIDTH, PAGE_HEIGHT, BALLOON_IMAGES } from "./constants";
import "./App.css";

 const STORAGE_KEY = "webtoon-conte-project";
 const CHARACTER_STORAGE_KEY = "webtoon-character-presets";

function App() {

  const [pages, setPages] = useState(() => {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (saved) {
    return JSON.parse(saved);
  }

  return [{ id: 1, title: "페이지 1", panels: [], balloons: [], drawings: [] }];
});
  const pageRefs = useRef({});
  const canvasWrapRef = useRef(null);
  const pinchRef = useRef(null);
  const [activePageId, setActivePageId] = useState(1);
  const [zoom, setZoom] = useState(() => {
  return window.innerWidth <= 768 ? 0.3 : 1;
});
  const [scrollInfo, setScrollInfo] = useState({
    scrollTop: 0,
    width: 1,
    height: 1,
  });

  const [dialogue, setDialogue] = useState("");
const [balloonType, setBalloonType] = useState("normal");

const [shapeType, setShapeType] = useState("rect");
const [shapeColor, setShapeColor] = useState("#000000");
const [shapeStrokeWidth, setShapeStrokeWidth] = useState(3);
const [recentColors, setRecentColors] = useState([
  "#000000",
  "#0066ff",
  "#ff4d4d",
]);

const [characterName, setCharacterName] = useState("");
const [characterColor, setCharacterColor] = useState("#000000");
const [characterTextColor, setCharacterTextColor] = useState("#ffffff");
const [characterPresets, setCharacterPresets] = useState(() => {
  const saved = localStorage.getItem(CHARACTER_STORAGE_KEY);
  return saved ? JSON.parse(saved) : [];
});
const [selected, setSelected] = useState(null);
const [action, setAction] = useState(null);

// 펜/지우개 도구 설정
const [drawingTool, setDrawingTool] = useState(null);
const [penColor, setPenColor] = useState("#111111");
const [penWidth, setPenWidth] = useState(3);
const [eraserWidth, setEraserWidth] = useState(28);
const drawingPointerRef = useRef(null);
const pendingDrawingPointsRef = useRef([]);
const drawingFrameRef = useRef(null);

const flushDrawingPoints = () => {
  const pending = pendingDrawingPointsRef.current;
  if (!pending.length) return;

  pendingDrawingPointsRef.current = [];
  if (drawingFrameRef.current !== null) {
    cancelAnimationFrame(drawingFrameRef.current);
    drawingFrameRef.current = null;
  }

  const current = drawingPointerRef.current;
  if (!current) return;
  const points = pending;

  setPages((prev) =>
    prev.map((page) => {
      if (page.id !== activePageId) return page;
      return {
        ...page,
        drawings: (page.drawings || []).map((stroke) => {
          if (current.type === "pen" && stroke.id === current.strokeId) {
            return { ...stroke, points: [...stroke.points, ...points] };
          }
          if (current.type === "eraser") {
            return {
              ...stroke,
              erasures: (stroke.erasures || []).map((erasure) =>
                erasure.id === current.erasureId
                  ? { ...erasure, points: [...erasure.points, ...points] }
                  : erasure
              ),
            };
          }
          return stroke;
        }),
      };
    })
  );
};

useEffect(() => {
  // 드로잉 중에는 포인터 이벤트마다 저장하지 않고, 입력이 잠시 멈춘 뒤 저장합니다.
  const saveTimer = window.setTimeout(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pages));
  }, 500);
  return () => window.clearTimeout(saveTimer);
}, [pages]);

useEffect(() => {
  localStorage.setItem(
    CHARACTER_STORAGE_KEY,
    JSON.stringify(characterPresets)
  );
}, [characterPresets]);

useEffect(() => {
  if (!pages.find((page) => page.id === activePageId)) {
    setActivePageId(pages[0]?.id || 1);
  }
}, [pages, activePageId]);

const activePage = pages.find((page) => page.id === activePageId);

  const updateScrollInfo = () => {
    const el = canvasWrapRef.current;
    if (!el) return;

    setScrollInfo({
      scrollTop: el.scrollTop,
      width: el.clientWidth,
      height: el.clientHeight,
    });
  };

  const getMousePosition = (e) => {
    const pageEl = pageRefs.current[activePageId];
    if (!pageEl) return { x: 0, y: 0 };

    const rect = pageEl.getBoundingClientRect();
    const scale = PAGE_WIDTH / rect.width;

    return {
      x: (e.clientX - rect.left) * scale,
      y: (e.clientY - rect.top) * scale,
    };
  };

  const startDrawing = (e) => {
    // pressure 값은 기기/드라이버에 따라 호버 중에도 남을 수 있으므로
    // 실제 주 입력 버튼(펜촉 접촉)이 눌린 경우에만 그리기를 시작합니다.
    if (typeof e.buttons === "number" && (e.buttons & 1) !== 1) return;
    if (e.button !== undefined && e.button !== 0) return;

    const point = getMousePosition(e);
    setSelected(null);

    if (drawingTool === "pen") {
      const stroke = {
        id: Date.now() + Math.random(),
        color: penColor,
        width: penWidth,
        points: [point],
        erasures: [],
      };

      setPages((prev) =>
        prev.map((page) =>
          page.id === activePageId
            ? { ...page, drawings: [...(page.drawings || []), stroke] }
            : page
        )
      );
      drawingPointerRef.current = {
        type: "pen",
        strokeId: stroke.id,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
      };
      return;
    }

    const erasureId = Date.now() + Math.random();
    setPages((prev) =>
      prev.map((page) => {
        if (page.id !== activePageId) return page;
        return {
          ...page,
          drawings: (page.drawings || []).map((stroke) => ({
            ...stroke,
            erasures: [
              ...(stroke.erasures || []),
              { id: erasureId, width: eraserWidth, points: [point] },
            ],
          })),
        };
      })
    );
    drawingPointerRef.current = {
      type: "eraser",
      erasureId,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
    };
  };

  const continueDrawing = (e) => {
    const current = drawingPointerRef.current;
    if (!current) return;
    if (current.pointerId !== undefined && e.pointerId !== current.pointerId) return;

    // 포인터 이동마다 React 상태를 갱신하지 않고, 한 프레임에 모아 반영합니다.
    pendingDrawingPointsRef.current.push(getMousePosition(e));
    if (drawingFrameRef.current === null) {
      drawingFrameRef.current = requestAnimationFrame(() => {
        drawingFrameRef.current = null;
        flushDrawingPoints();
      });
    }
  };

  const stopDrawing = () => {
    // 펜을 뗄 때 아직 반영되지 않은 마지막 점까지 저장합니다.
    flushDrawingPoints();
    drawingPointerRef.current = null;
  };


  const addPage = () => {
    const newId = Date.now();

    setPages([
      ...pages,
      {
        id: newId,
        title: `페이지 ${pages.length + 1}`,
        panels: [],
        balloons: [],
        drawings: [],
      },
    ]);

    setActivePageId(newId);
    setSelected(null);
  };

  const deletePage = (pageId) => {
    if (pages.length === 1) {
      alert("페이지는 최소 1개 있어야 합니다.");
      return;
    }

    const target = pages.find((page) => page.id === pageId);
    const ok = window.confirm(`${target?.title || "이 페이지"}를 삭제할까요?`);

    if (!ok) return;

    const filtered = pages.filter((page) => page.id !== pageId);
    setPages(filtered);
    setActivePageId(pageId === activePageId ? filtered[0].id : activePageId);
    setSelected(null);
  };

const getVisibleCanvasCenter = () => {
  const wrapEl = canvasWrapRef.current;

  if (!wrapEl) {
    return {
      x: PAGE_WIDTH / 2,
      y: 400,
    };
  }

  return {
    x: PAGE_WIDTH / 2,
    y: (wrapEl.scrollTop + wrapEl.clientHeight / 2) / zoom,
  };
};

const addPanel = () => {
  const center = getVisibleCanvasCenter();

  const newPanel = {
    id: Date.now(),
    x: center.x - 280,
    y: center.y - 210,
    width: 560,
    height: 420,
  };

  setPages((prev) =>
    prev.map((page) =>
      page.id === activePageId
        ? { ...page, panels: [...page.panels, newPanel] }
        : page
    )
  );

  setSelected(null);
};

  const updatePanel = (pageId, panelId, changes) => {
    setPages((prev) =>
      prev.map((page) =>
        page.id === pageId
          ? {
              ...page,
              panels: page.panels.map((panel) =>
                panel.id === panelId ? { ...panel, ...changes } : panel
              ),
            }
          : page
      )
    );
  };

const deleteSelectedShape = () => {
  if (selected?.type !== "shape") return;

  setPages((prev) =>
    prev.map((page) =>
      page.id === selected.pageId
        ? {
            ...page,
            shapes: (page.shapes || []).filter(
              (shape) => shape.id !== selected.itemId
            ),
          }
        : page
    )
  );

  setSelected(null);
};
const center = getVisibleCanvasCenter();

  const addBalloon = () => {
    if (!dialogue.trim()) return;

    const newBalloon = {
      id: Date.now(),
      text: dialogue,
      type: balloonType,
  x: center.x - 130,
  y: center.y - 75,
      width: 260,
      height: 150,
    };

    setPages((prev) =>
      prev.map((page) =>
        page.id === activePageId
          ? { ...page, balloons: [...page.balloons, newBalloon] }
          : page
      )
    );

    setDialogue("");
  };

const addShape = () => {
  const centerX = PAGE_WIDTH / 2;
  const centerY = scrollInfo
    ? (scrollInfo.scrollTop + scrollInfo.height / 2) / zoom
    : 400;

  const newShape = {
    id: Date.now(),
    type: shapeType,
    x: centerX,
    y: centerY,
    width: 120,
    height: 120,
    color: shapeColor,
    fillColor: shapeColor,
    strokeWidth: shapeStrokeWidth,
  };

  setPages((prev) =>
    prev.map((page) =>
      page.id === activePageId
        ? {
            ...page,
            shapes: [...(page.shapes || []), newShape],
          }
        : page
    )
  );

  setRecentColors((prev) => {
    const next = [shapeColor, ...prev.filter((color) => color !== shapeColor)];
    return next.slice(0, 8);
  });
};

const exportTextFile = () => {
  const text = pages
    .map((page, pageIndex) => {
      const balloonTexts = (page.balloons || [])
        .map((balloon) => balloon.text || "")
        .filter((text) => text.trim() !== "");

      if (balloonTexts.length === 0) {
        return `[페이지 ${pageIndex + 1}]`;
      }

      return [`[페이지 ${pageIndex + 1}]`, "", ...balloonTexts].join("\n\n");
    })
    .join("\n\n");

  const blob = new Blob([text], {
    type: "text/plain;charset=utf-8",
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "webtoon-dialogue.txt";
  link.click();

  URL.revokeObjectURL(url);
};

const importTextFile = (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = (event) => {
    const text = event.target.result;

    const blocks = text
      .split(/\n\s*\n/)
      .map((block) => block.trim())
      .filter(Boolean);

    if (blocks.length === 0) {
      alert("불러올 대사가 없습니다.");
      return;
    }

    const center = getVisibleCanvasCenter();

    const newBalloons = blocks.map((block, index) => ({
      id: Date.now() + index,
      text: block,
      type: balloonType,
      x: center.x - 130,
      y: center.y - 75 + index * 190,
      width: 260,
      height: 150,
    }));

    setPages((prev) =>
      prev.map((page) =>
        page.id === activePageId
          ? { ...page, balloons: [...page.balloons, ...newBalloons] }
          : page
      )
    );

    e.target.value = "";
  };



  reader.readAsText(file, "UTF-8");
};

const saveCharacterPreset = () => {
  if (!characterName.trim()) return;

  const newPreset = {
  id: Date.now(),
  name: characterName.trim(),
  color: characterColor,
  textColor: characterTextColor,
};

  setCharacterPresets((prev) => [...prev, newPreset]);
  setCharacterName("");
};

const deleteCharacterPreset = (presetId) => {
  setCharacterPresets((prev) =>
    prev.filter((preset) => preset.id !== presetId)
  );
};

const addCharacterMarker = (preset) => {
  const selectedPanel =
    selected?.type === "panel"
      ? activePage?.panels?.find((panel) => panel.id === selected.itemId)
      : null;

  const center = getVisibleCanvasCenter();
  const markerSize = 90;

  const newShape = {
    id: Date.now(),
    type: "character",

    x: selectedPanel
      ? selectedPanel.x + selectedPanel.width / 2
      : center.x,

    y: selectedPanel
      ? selectedPanel.y + selectedPanel.height / 2
      : center.y,

    width: markerSize,
    height: markerSize,

    color: preset.color,
    fillColor: preset.color,
    strokeWidth: 3,

    label: preset.name,
    textColor: preset.textColor,

    panelId: selectedPanel ? selectedPanel.id : null,
  };

  setPages((prev) =>
    prev.map((page) =>
      page.id === activePageId
        ? {
            ...page,
            shapes: [...(page.shapes || []), newShape],
          }
        : page
    )
  );

  setSelected({
    type: "shape",
    pageId: activePageId,
    itemId: newShape.id,
  });
};

  const updateBalloon = (pageId, balloonId, changes) => {
  setPages((prev) =>
    prev.map((page) =>
      page.id === pageId
        ? {
            ...page,
            balloons: page.balloons.map((balloon) =>
              balloon.id === balloonId ? { ...balloon, ...changes } : balloon
            ),
          }
        : page
    )
  );
};

const updateShape = (pageId, shapeId, changes) => {
  setPages((prev) =>
    prev.map((page) =>
      page.id === pageId
        ? {
            ...page,
            shapes: (page.shapes || []).map((shape) =>
              shape.id === shapeId ? { ...shape, ...changes } : shape
            ),
          }
        : page
    )
  );
};

const deleteSelectedPanel = () => {
  if (!selected || selected.type !== "panel") return;

  setPages((prev) =>
    prev.map((page) =>
      page.id === selected.pageId
        ? {
            ...page,
            panels: page.panels.filter(
              (panel) => panel.id !== selected.itemId
            ),
          }
        : page
    )
  );

  setSelected(null);
};

  const deleteSelectedBalloon = () => {
    if (!selected || selected.type !== "balloon") return;

    setPages((prev) =>
      prev.map((page) =>
        page.id === selected.pageId
          ? {
              ...page,
              balloons: page.balloons.filter(
                (balloon) => balloon.id !== selected.itemId
              ),
            }
          : page
      )
    );

    setSelected(null);
  };

  const startPanelMove = (e, panel) => {
    e.stopPropagation();

    const mouse = getMousePosition(e);

    setSelected({
      type: "panel",
      pageId: activePageId,
      itemId: panel.id,
    });

    setAction({
      kind: "panel",
      type: "move",
      pageId: activePageId,
      itemId: panel.id,
      offsetX: mouse.x - panel.x,
      offsetY: mouse.y - panel.y,
    });
  };

  const startPanelResize = (e, panel, corner) => {
    e.stopPropagation();
    e.preventDefault();

    e.currentTarget.setPointerCapture?.(e.pointerId);
    
    const mouse = getMousePosition(e);

    setSelected({
      type: "panel",
      pageId: activePageId,
      itemId: panel.id,
    });

    setAction({
      kind: "panel",
      type: "resize",
      pageId: activePageId,
      itemId: panel.id,
      corner,
      startMouseX: mouse.x,
      startMouseY: mouse.y,
      startX: panel.x,
      startY: panel.y,
      startWidth: panel.width,
      startHeight: panel.height,
    });
  };

  const startBalloonMove = (e, balloon) => {
    e.stopPropagation();

    const mouse = getMousePosition(e);

    setSelected({
      type: "balloon",
      pageId: activePageId,
      itemId: balloon.id,
    });

    setAction({
      kind: "balloon",
      type: "move",
      pageId: activePageId,
      itemId: balloon.id,
      offsetX: mouse.x - balloon.x,
      offsetY: mouse.y - balloon.y,
    });
  };

  const startBalloonResize = (e, balloon, corner) => {
  e.stopPropagation();
  e.preventDefault();

  e.currentTarget.setPointerCapture?.(e.pointerId);

  const mouse = getMousePosition(e);

  setSelected({
    type: "balloon",
    pageId: activePageId,
    itemId: balloon.id,
  });

  setAction({
    kind: "balloon",
    type: "resize",
    pageId: activePageId,
    itemId: balloon.id,
    corner,

    startMouseX: mouse.x,
    startMouseY: mouse.y,

    startX: balloon.x,
    startY: balloon.y,

    startWidth: balloon.width,
    startHeight: balloon.height,
  });
};

const startShapeMove = (e, shape) => {
  e.stopPropagation();
  e.preventDefault();

  const startMouse = getMousePosition(e);
  const offsetX = startMouse.x - shape.x;
  const offsetY = startMouse.y - shape.y;

  setSelected({
    type: "shape",
    pageId: activePageId,
    itemId: shape.id,
  });

setPages((prev) =>
  prev.map((page) => {
    if (page.id !== activePageId) return page;

    const shapes = page.shapes || [];
    const targetShape = shapes.find((item) => item.id === shape.id);

    if (!targetShape) return page;

    return {
      ...page,
      shapes: [
        ...shapes.filter((item) => item.id !== shape.id),
        targetShape,
      ],
    };
  })
);

const handleMove = (moveEvent) => {
  const mouse = getMousePosition(moveEvent);

  const nextX = mouse.x - offsetX;
  const nextY = mouse.y - offsetY;

  setPages((prev) =>
    prev.map((page) =>
      page.id === activePageId
        ? {
            ...page,
            shapes: (page.shapes || []).map((item) =>
              item.id === shape.id
                ? {
                    ...item,
                    x: nextX,
                    y: nextY,
                  }
                : item
            ),
          }
        : page
    )
  );
};

  const handleUp = () => {
    window.removeEventListener("pointermove", handleMove);
    window.removeEventListener("pointerup", handleUp);
  };

  window.addEventListener("pointermove", handleMove);
  window.addEventListener("pointerup", handleUp);
};

const startShapeResize = (e, shape, corner) => {
  e.stopPropagation();
  e.preventDefault();

  const startMouse = getMousePosition(e);

  setSelected({
    type: "shape",
    pageId: activePageId,
    itemId: shape.id,
  });

  const handleMove = (moveEvent) => {
    const mouse = getMousePosition(moveEvent);
    const dx = mouse.x - startMouse.x;
    const dy = mouse.y - startMouse.y;

    let newX = shape.x;
    let newY = shape.y;
    let newWidth = shape.width;
    let newHeight = shape.height;

    if (corner.includes("right")) {
      newWidth = shape.width + dx;
    }

    if (corner.includes("left")) {
      newWidth = shape.width - dx;
      newX = shape.x + dx / 2;
    }

    if (corner.includes("bottom")) {
      newHeight = shape.height + dy;
    }

    if (corner.includes("top")) {
      newHeight = shape.height - dy;
      newY = shape.y + dy / 2;
    }

    setPages((prev) =>
      prev.map((page) =>
        page.id === activePageId
          ? {
              ...page,
              shapes: (page.shapes || []).map((item) =>
                item.id === shape.id
                  ? {
                      ...item,
                      x: newX,
                      y: newY,
                      width: Math.max(20, newWidth),
                      height: Math.max(20, newHeight),
                    }
                  : item
              ),
            }
          : page
      )
    );
  };

  const handleUp = () => {
    window.removeEventListener("pointermove", handleMove);
    window.removeEventListener("pointerup", handleUp);
  };

  window.addEventListener("pointermove", handleMove);
  window.addEventListener("pointerup", handleUp);
};

const onMouseMove = (e) => {
  if (!action) return;

  const mouse = getMousePosition(e);

  if (action.kind === "panel") {
    if (action.type === "move") {
      updatePanel(action.pageId, action.itemId, {
        x: mouse.x - action.offsetX,
        y: mouse.y - action.offsetY,
      });
    }

    if (action.type === "resize") {
      const dx = mouse.x - action.startMouseX;
      const dy = mouse.y - action.startMouseY;

      let newX = action.startX;
      let newY = action.startY;
      let newWidth = action.startWidth;
      let newHeight = action.startHeight;

      if (action.corner.includes("right")) newWidth = action.startWidth + dx;
      if (action.corner.includes("left")) {
        newWidth = action.startWidth - dx;
        newX = action.startX + dx / 2;
      }

      if (action.corner.includes("bottom")) newHeight = action.startHeight + dy;
      if (action.corner.includes("top")) {
        newHeight = action.startHeight - dy;
        newY = action.startY + dy / 2;
      }

      updatePanel(action.pageId, action.itemId, {
        x: newX,
        y: newY,
        width: Math.max(80, newWidth),
        height: Math.max(4, newHeight),
      });
    }
  }

  if (action.kind === "balloon") {
    if (action.type === "move") {
      updateBalloon(action.pageId, action.itemId, {
        x: mouse.x - action.offsetX,
        y: mouse.y - action.offsetY,
      });
    }

  if (action.kind === "shape") {
    if (action.type === "move") {
      updateShape(action.pageId, action.itemId, {
        x: mouse.x - action.offsetX,
        y: mouse.y - action.offsetY,
      });
    }

    if (action.type === "resize") {
      const dx = mouse.x - action.startMouseX;
      const dy = mouse.y - action.startMouseY;

      let newX = action.startX;
      let newY = action.startY;
      let newWidth = action.startWidth;
      let newHeight = action.startHeight;

      if (action.corner.includes("right")) newWidth = action.startWidth + dx;

      if (action.corner.includes("left")) {
        newWidth = action.startWidth - dx;
        newX = action.startX + dx / 2;
      }

      if (action.corner.includes("bottom")) newHeight = action.startHeight + dy;

      if (action.corner.includes("top")) {
        newHeight = action.startHeight - dy;
        newY = action.startY + dy / 2;
      }

      updateShape(action.pageId, action.itemId, {
        x: newX,
        y: newY,
        width: Math.max(20, newWidth),
        height: Math.max(20, newHeight),
      });
    }
  }

    if (action.type === "resize") {
      const dx = mouse.x - action.startMouseX;
      const dy = mouse.y - action.startMouseY;

      let newX = action.startX;
      let newY = action.startY;
      let newWidth = action.startWidth;
      let newHeight = action.startHeight;

      if (action.corner.includes("right")) newWidth = action.startWidth + dx;
      if (action.corner.includes("left")) {
        newWidth = action.startWidth - dx;
        newX = action.startX + dx / 2;
      }

      if (action.corner.includes("bottom")) newHeight = action.startHeight + dy;
      if (action.corner.includes("top")) {
        newHeight = action.startHeight - dy;
        newY = action.startY + dy / 2;
      }

      updateBalloon(action.pageId, action.itemId, {
        x: newX,
        y: newY,
        width: Math.max(80, newWidth),
        height: Math.max(50, newHeight),
      });
    }
  }
};

  const stopAction = () => {
    setAction(null);
  };

useEffect(() => {
  if (!action) return;

  const handlePointerMove = (e) => {
    onMouseMove(e);
  };

  const handlePointerUp = () => {
    stopAction();
  };

  window.addEventListener("pointermove", handlePointerMove);
  window.addEventListener("pointerup", handlePointerUp);

  return () => {
    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerup", handlePointerUp);
  };
}, [action]);

  const exportSinglePage = async (page) => {
    const node = pageRefs.current[page.id];
    if (!node) return;

    const oldTransform = node.style.transform;
    node.style.transform = "none";

    const dataUrl = await toPng(node, {
      cacheBust: true,
      pixelRatio: 1,
      backgroundColor: "#ffffff",
    });

    node.style.transform = oldTransform;

    const link = document.createElement("a");
    link.download = `${page.title}.png`;
    link.href = dataUrl;
    link.click();
  };

  const exportAllPages = async () => {
    for (const page of pages) {
      setActivePageId(page.id);
      await new Promise((resolve) => setTimeout(resolve, 300));
      await exportSinglePage(page);
    }
  };
const saveProjectFile = () => {
  const projectData = {
    version: 1,
    savedAt: new Date().toISOString(),
    pages,
  };

  const blob = new Blob([JSON.stringify(projectData, null, 2)], {
    type: "application/json",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "webtoon-conte-project.json";
  link.click();

  URL.revokeObjectURL(url);
};

const loadProjectFile = (e) => {
 
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = (event) => {
    try {
      const projectData = JSON.parse(event.target.result);

      if (!projectData.pages) {
        alert("올바른 프로젝트 파일이 아닙니다.");
        return;
      }

      setPages(projectData.pages);
      setActivePageId(projectData.pages[0]?.id || 1);
      setSelected(null);

      alert("프로젝트를 불러왔습니다.");
    } catch (error) {
      alert("파일을 불러오는 중 오류가 발생했습니다.");
    }
  };

  reader.readAsText(file);
};
const createNewProject = () => {
  const ok = window.confirm(
    "현재 작업 내용을 모두 지우고 새 프로젝트를 만드시겠습니까?"
  );

  if (!ok) return;

  const firstPage = {
    id: Date.now(),
    title: "페이지 1",
    panels: [],
    balloons: [],
    drawings: [],
  };

  setPages([firstPage]);
  setActivePageId(firstPage.id);
  setSelected(null);
  localStorage.removeItem(STORAGE_KEY);
};
const getTouchDistance = (touches) => {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.sqrt(dx * dx + dy * dy);
};

const handleTouchStart = (e) => {
  if (e.touches.length !== 2) return;

  e.preventDefault();

  pinchRef.current = {
    startDistance: getTouchDistance(e.touches),
    startZoom: zoom,
  };
};

const handleTouchMove = (e) => {
  if (e.touches.length !== 2 || !pinchRef.current) return;

  e.preventDefault();

  const currentDistance = getTouchDistance(e.touches);
  const scale = currentDistance / pinchRef.current.startDistance;
  const nextZoom = pinchRef.current.startZoom * scale;

  const minZoom = window.innerWidth <= 768 ? 0.15 : 0.3;
  const maxZoom = 2;

  setZoom(Math.max(minZoom, Math.min(maxZoom, nextZoom)));
};

const handleTouchEnd = () => {
  pinchRef.current = null;
};

  const scrollNavigator = (e) => {
    const nav = e.currentTarget.getBoundingClientRect();
    const yRatio = (e.clientY - nav.top) / nav.height;

    const el = canvasWrapRef.current;
    if (!el) return;

    el.scrollTop = PAGE_HEIGHT * zoom * yRatio - el.clientHeight / 2;
    updateScrollInfo();
  };

  const selectedBalloon =
    selected?.type === "balloon" &&
    pages
      .find((page) => page.id === selected.pageId)
      ?.balloons.find((balloon) => balloon.id === selected.itemId);

  const selectedPanel =
    selected?.type === "panel" &&
    pages
      .find((page) => page.id === selected.pageId)
      ?.panels.find((panel) => panel.id === selected.itemId);

  const navigatorTop = (scrollInfo.scrollTop / (PAGE_HEIGHT * zoom)) * 100;
  const navigatorHeight = (scrollInfo.height / (PAGE_HEIGHT * zoom)) * 100;

  return (
    <div className="app">
      <div className="main-area">
        <PageTabs
  pages={pages}
  activePageId={activePageId}
  setActivePageId={setActivePageId}
  setSelected={setSelected}
  addPage={addPage}
  deletePage={deletePage}
/>

        <div
          className="canvas-wrap"
          ref={canvasWrapRef}
          onScroll={updateScrollInfo}
        >
          <CanvasPage
  activePage={activePage}
  pageRefs={pageRefs}
  zoom={zoom}
  selected={selected}
  setSelected={setSelected}
  onMouseMove={onMouseMove}
  stopAction={stopAction}
  startPanelMove={startPanelMove}
  startPanelResize={startPanelResize}
  startBalloonMove={startBalloonMove}
  startBalloonResize={startBalloonResize}
  startShapeMove={startShapeMove}
  startShapeResize={startShapeResize}
  handleTouchStart={handleTouchStart}
  handleTouchMove={handleTouchMove}
  handleTouchEnd={handleTouchEnd}
  drawingTool={drawingTool}
  startDrawing={startDrawing}
  continueDrawing={continueDrawing}
  stopDrawing={stopDrawing}
/>
        </div>
      </div>

              <Sidebar
        activePage={activePage}
        PAGE_WIDTH={PAGE_WIDTH}
        PAGE_HEIGHT={PAGE_HEIGHT}
        zoom={zoom}
        setZoom={setZoom}
        navigatorTop={navigatorTop}
        navigatorHeight={navigatorHeight}
        scrollNavigator={scrollNavigator}
        addPanel={addPanel}
        exportSinglePage={exportSinglePage}
        exportAllPages={exportAllPages}
        saveProjectFile={saveProjectFile}
        loadProjectFile={loadProjectFile}
        createNewProject={createNewProject}
        balloonType={balloonType}
        setBalloonType={setBalloonType}
        dialogue={dialogue}
        setDialogue={setDialogue}
        addBalloon={addBalloon}
        addShape={addShape}
        deleteSelectedShape={deleteSelectedShape}
        shapeType={shapeType}
        setShapeType={setShapeType}
        shapeColor={shapeColor}
        setShapeColor={setShapeColor}
        shapeStrokeWidth={shapeStrokeWidth}
        setShapeStrokeWidth={setShapeStrokeWidth}
        recentColors={recentColors}
        setRecentColors={setRecentColors}
        importTextFile={importTextFile}
        selectedBalloon={selectedBalloon}
        selectedPanel={selectedPanel}
        selected={selected}
        updateBalloon={updateBalloon}
        deleteSelectedBalloon={deleteSelectedBalloon}
        deleteSelectedPanel={deleteSelectedPanel}
        characterName={characterName}
        setCharacterName={setCharacterName}
        characterColor={characterColor}
        setCharacterColor={setCharacterColor}
        characterPresets={characterPresets}
        saveCharacterPreset={saveCharacterPreset}
        addCharacterMarker={addCharacterMarker}
        characterTextColor={characterTextColor}
        setCharacterTextColor={setCharacterTextColor}
        deleteCharacterPreset={deleteCharacterPreset}
        exportTextFile={exportTextFile}
        drawingTool={drawingTool}
        setDrawingTool={setDrawingTool}
        penColor={penColor}
        setPenColor={setPenColor}
        penWidth={penWidth}
        setPenWidth={setPenWidth}
        eraserWidth={eraserWidth}
        setEraserWidth={setEraserWidth}
      />
    </div>
  );
}

export default App;