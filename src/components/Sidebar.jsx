import Navigator from "./Navigator";

function Sidebar({
  activePage,
  PAGE_WIDTH,
  PAGE_HEIGHT,
  zoom,
  setZoom,
  navigatorTop,
  navigatorHeight,
  scrollNavigator,

  addPanel,
  exportSinglePage,
  exportAllPages,
  saveProjectFile,
  loadProjectFile,
  createNewProject,

  balloonType,
  setBalloonType,
  dialogue,
  setDialogue,
  addBalloon,
  addShape,
  deleteSelectedShape,
  importTextFile,

  selectedBalloon,
  selectedPanel,
  selected,
  updateBalloon,
  deleteSelectedBalloon,
  deleteSelectedPanel,

  shapeType,
  setShapeType,
  shapeColor,
  setShapeColor,
  shapeStrokeWidth,
  setShapeStrokeWidth,
  recentColors,
  setRecentColors,

 characterName,
setCharacterName,
characterColor,
setCharacterColor,
characterTextColor,
setCharacterTextColor,
characterPresets,
saveCharacterPreset,
addCharacterMarker,
deleteCharacterPreset,
exportTextFile,
drawingTool,
setDrawingTool,
penColor,
setPenColor,
penWidth,
setPenWidth,
eraserWidth,
setEraserWidth,
}) {
  return (
    <div className="sidebar">
      <div className="toolbar-row">
        <button
          className={`tool-icon ${drawingTool === "pen" ? "active-tool" : ""}`}
          title="펜 도구"
          onClick={() => setDrawingTool((current) => current === "pen" ? null : "pen")}
        >
          ✏️
        </button>
        <button
          className={`tool-icon ${drawingTool === "eraser" ? "active-tool" : ""}`}
          title="부분 지우개"
          onClick={() => setDrawingTool((current) => current === "eraser" ? null : "eraser")}
        >
          🧽
        </button>
        <button className="tool-icon" title="웹툰 칸 추가" onClick={addPanel}>
          📐
        </button>

        <button
          className="tool-icon"
          title="현재 페이지 PNG"
          onClick={() => activePage && exportSinglePage(activePage)}
        >
          🖼️
        </button>

        <button
          className="tool-icon"
          title="전체 PNG 내보내기"
          onClick={exportAllPages}
        >
          📚
        </button>

        <button
          className="tool-icon"
          title="새 프로젝트"
          onClick={createNewProject}
        >
          ＋
        </button>

        <button
          className="tool-icon"
          title="프로젝트 저장"
          onClick={saveProjectFile}
        >
          💾
        </button>

        <label className="tool-icon file-icon" title="프로젝트 불러오기">
          🗂️
          <input type="file" accept=".json" onChange={loadProjectFile} hidden />
        </label>

        <label className="tool-icon file-icon" title="TXT 대사 불러오기">
          📥
          <input type="file" accept=".txt" onChange={importTextFile} hidden />
        </label>

        <button
        className="tool-icon"
        title="TXT 대사 내보내기"
        onClick={exportTextFile}
>
  📤
</button>

      </div>

      {drawingTool && (
      <div className="drawing-tool-settings">
        <h3>{drawingTool === "pen" ? "펜 설정" : "지우개 설정"}</h3>
        {drawingTool === "pen" ? (
          <>
            <label>펜 색상</label>
            <input
              type="color"
              value={penColor}
              onChange={(e) => setPenColor(e.target.value)}
            />
            <label>펜 굵기: {penWidth}px</label>
            <input
              type="range"
              min="1"
              max="30"
              value={penWidth}
              onChange={(e) => setPenWidth(Number(e.target.value))}
            />
            <p className="tip">펜 모드가 켜져 있어요. 펜 아이콘을 다시 누르면 칸과 말풍선 편집 모드로 돌아갑니다.</p>
          </>
        ) : drawingTool === "eraser" ? (
          <>
            <label>지우개 크기: {eraserWidth}px</label>
            <input
              type="range"
              min="5"
              max="120"
              value={eraserWidth}
              onChange={(e) => setEraserWidth(Number(e.target.value))}
            />
            <p className="tip">지우개 모드가 켜져 있어요. 지우개 아이콘을 다시 누르면 칸과 말풍선 편집 모드로 돌아갑니다.</p>
          </>
        ) : null}
      </div>
      )}

      <Navigator
        activePage={activePage}
        PAGE_WIDTH={PAGE_WIDTH}
        PAGE_HEIGHT={PAGE_HEIGHT}
        zoom={zoom}
        setZoom={setZoom}
        navigatorTop={navigatorTop}
        navigatorHeight={navigatorHeight}
        scrollNavigator={scrollNavigator}
      />

      <hr />

      {selectedBalloon && (
        <>
          <h3>선택 항목 편집</h3>

          <label>대사 수정</label>
          <textarea
            value={selectedBalloon.text}
            onChange={(e) =>
              updateBalloon(selected.pageId, selected.itemId, {
                text: e.target.value,
              })
            }
          />

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={selectedBalloon.maskOverlap || false}
              onChange={(e) =>
                updateBalloon(selected.pageId, selected.itemId, {
                  maskOverlap: e.target.checked,
                })
              }
            />
            겹친 선 지우기
          </label>

          {selectedBalloon.maskOverlap && (
            <>
              <label>마스크 크기</label>
              <input
                type="range"
                min="20"
                max="150"
                value={selectedBalloon.maskSize || 70}
                onChange={(e) =>
                  updateBalloon(selected.pageId, selected.itemId, {
                    maskSize: Number(e.target.value),
                  })
                }
              />

              <div className="slider-value">
                {selectedBalloon.maskSize || 70}px
              </div>
            </>
          )}

          <label>말풍선 종류</label>
          <select
            value={selectedBalloon.type}
            onChange={(e) =>
              updateBalloon(selected.pageId, selected.itemId, {
                type: e.target.value,
              })
            }
          >
            <option value="normal">일반 말풍선</option>
            <option value="thought">성게 풍선</option>
            <option value="shout">외침 말풍선</option>
            <option value="narration">내레이션 박스</option>
            <option value="text">텍스트만</option>
          </select>

          <button className="delete-button" onClick={deleteSelectedBalloon}>
            말풍선 삭제
          </button>

          <hr />
        </>
      )}

      {selectedPanel && (
        <>
          <h3>선택 항목 편집</h3>

          <p className="tip">
            웹툰 칸이 선택되었습니다. 드래그로 이동, 네 모서리 핸들로 크기
            조절 가능합니다.
          </p>

          <button className="delete-button" onClick={deleteSelectedPanel}>
            웹툰 칸 삭제
          </button>

          <hr />
        </>
      )}

{selected?.type === "shape" && (
  <>
    <h3>선택 항목 편집</h3>

    <p className="tip">
      캐릭터 마커가 선택되었습니다. 드래그로 이동, 네 모서리 핸들로 크기
      조절 가능합니다.
    </p>

    <button className="delete-button" onClick={deleteSelectedShape}>
      캐릭터 마커 삭제
    </button>

    <hr />
  </>
)}

      <h3>새 말풍선 만들기</h3>

      <label>말풍선 종류</label>
      <select
        value={balloonType}
        onChange={(e) => setBalloonType(e.target.value)}
      >
        <option value="normal">일반 말풍선</option>
        <option value="thought">성게 풍선</option>
        <option value="shout">외침 말풍선</option>
        <option value="narration">내레이션 박스</option>
        <option value="text">텍스트만</option>
      </select>

      <textarea
        value={dialogue}
        onChange={(e) => setDialogue(e.target.value)}
        placeholder="대사를 입력하세요"
      />

      <button onClick={addBalloon}>말풍선 생성</button>

      <hr />

    <h3>캐릭터 마커</h3>

{characterPresets.length > 0 && (
  <div className="character-preset-list">
    {characterPresets.map((preset) => (
      <div key={preset.id} className="character-preset-item">
        <button
          className="character-preset-button"
          onClick={() => addCharacterMarker(preset)}
        >
          <span
            className="character-color-dot"
            style={{ background: preset.color }}
          />
          {preset.name}
        </button>

        <button
          type="button"
          className="character-preset-delete"
          onClick={() => deleteCharacterPreset(preset.id)}
          title="캐릭터 삭제"
        >
          ×
        </button>
      </div>
    ))}
  </div>
)}

<label>캐릭터명</label>
<input
  type="text"
  value={characterName}
  onChange={(e) => setCharacterName(e.target.value)}
  placeholder="예: A, 남주, 여주"
/>

<label>캐릭터 색상</label>
<input
  type="color"
  value={characterColor}
  onChange={(e) => setCharacterColor(e.target.value)}
/>

<label>글자 색상</label>

<div className="text-color-button-row">
  <button
    type="button"
    className={`text-color-button ${
      characterTextColor === "#000000" ? "selected" : ""
    }`}
    onClick={() => setCharacterTextColor("#000000")}
    title="검은색"
  >
    ■
  </button>

  <button
    type="button"
    className={`text-color-button ${
      characterTextColor === "#ffffff" ? "selected" : ""
    }`}
    onClick={() => setCharacterTextColor("#ffffff")}
    title="흰색"
  >
    □
  </button>
</div>

<button onClick={saveCharacterPreset}>캐릭터 저장</button>

    </div>
  );
}

export default Sidebar;