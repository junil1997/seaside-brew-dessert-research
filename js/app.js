/* 앱 초기화 · 라우팅 */
(async function () {
  try {
    await DB.open();
  } catch (e) {
    document.getElementById("view").innerHTML =
      `<div class="empty-state">브라우저 저장소(IndexedDB)를 열 수 없습니다.<br>
       크롬 또는 엣지 브라우저에서 실행해 주세요. 시크릿 모드에서는 데이터가 유지되지 않을 수 있습니다.<br>
       오류: ${esc(e && e.message)}</div>`;
    return;
  }

  window.APP = { taxonomy: await DB.getTaxonomy() };

  // 시연·검증용 주입 (데이터가 비어 있을 때만 동작)
  //   ?seed=sample → 가상 샘플 데이터만
  //   ?seed=real   → 실제 수집 데이터(수집데이터_전체.csv)만, 샘플 없음
  const seedMode = new URLSearchParams(location.search).get("seed");
  if (seedMode === "sample" || seedMode === "real") {
    const existing = await DB.getAll("products");
    if (!existing.length) {
      if (seedMode === "sample") await seedSampleData();
      else {
        try {
          const text = await fetch("수집데이터_전체.csv").then(r => r.ok ? r.text() : "");
          if (text) await Views.data.importRows("product", csvParse(text));
        } catch (e) { console.warn("수집 데이터 주입 실패", e); }
      }
    }
  }

  async function refreshDataStatus() {
    const [stores, products, candidates] = await Promise.all([
      DB.getAll("stores"), DB.getAll("products"), DB.getAll("candidates")
    ]);
    const sampleCnt = products.filter(p => p.isSample).length;
    document.getElementById("dataStatus").innerHTML =
      `매장 ${stores.length} · 제품 ${products.length} · 후보 ${candidates.length}` +
      (sampleCnt ? `<br><span style="color:#d9b944">샘플 제품 ${sampleCnt}건 포함</span>` : "");
  }
  window.refreshDataStatus = refreshDataStatus;

  const viewEl = document.getElementById("view");
  async function route() {
    const hash = (location.hash || "#dashboard").slice(1);
    const [name, param] = hash.split("/");
    const view = Views[name] || Views.dashboard;
    document.querySelectorAll(".nav-item").forEach(a => {
      a.classList.toggle("active", a.dataset.view === name);
    });
    APP.taxonomy = await DB.getTaxonomy();
    viewEl.innerHTML = '<div class="muted">불러오는 중…</div>';
    try {
      await view.render(viewEl, param);
    } catch (e) {
      console.error(e);
      viewEl.innerHTML = `<div class="empty-state">화면을 그리는 중 오류가 발생했습니다.<br>${esc(e && e.message)}</div>`;
    }
    refreshDataStatus();
  }

  window.addEventListener("hashchange", route);
  window.goto = (hash) => {
    if (location.hash === "#" + hash) route();
    else location.hash = hash;
  };
  route();
})();
