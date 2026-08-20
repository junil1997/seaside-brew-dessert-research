window.Views = window.Views || {};

/* 전국 매장 데이터베이스 */
Views.stores = {
  _filters: { q: "", region: "", tradeArea: "", storeType: "" },

  async render(el) {
    const t = APP.taxonomy;
    const f = this._filters;
    el.innerHTML = `
      <div class="view-header">
        <div>
          <div class="view-title">전국 매장 데이터베이스</div>
          <div class="view-desc">조사 대상 매장 등록·관리 (제품은 매장에 연결됩니다)</div>
        </div>
        <div class="view-actions">
          <button class="btn brown" onclick="Views.stores.openForm()">+ 매장 등록</button>
        </div>
      </div>
      <div class="filterbar">
        ${fText("st-f-q", "검색(매장명·브랜드·주소)", f.q)}
        ${fSelect("st-f-region", "지역", t.regions, f.region, { emptyLabel: "전체" })}
        ${fSelect("st-f-area", "상권 유형", t.tradeAreas, f.tradeArea, { emptyLabel: "전체" })}
        ${fSelect("st-f-type", "매장 유형", t.storeTypes, f.storeType, { emptyLabel: "전체" })}
        <div class="filter-foot">
          <button class="btn small" onclick="Views.stores.applyFilters()">필터 적용</button>
          <button class="btn small secondary" onclick="Views.stores.resetFilters()">초기화</button>
          <span class="filter-count" id="st-count"></span>
        </div>
      </div>
      <div id="st-list"></div>`;

    ["st-f-q"].forEach(id => document.getElementById(id).addEventListener("keydown", e => {
      if (e.key === "Enter") Views.stores.applyFilters();
    }));
    await this.renderList();
  },

  applyFilters() {
    this._filters = { q: gv("st-f-q"), region: gv("st-f-region"), tradeArea: gv("st-f-area"), storeType: gv("st-f-type") };
    this.renderList();
  },
  resetFilters() {
    this._filters = { q: "", region: "", tradeArea: "", storeType: "" };
    goto("stores");
  },

  async renderList() {
    const f = this._filters;
    let [stores, products] = await Promise.all([DB.getAll("stores"), DB.getAll("products")]);
    const prodCount = countBy(products, p => p.storeId);
    if (f.q) {
      const q = f.q.toLowerCase();
      stores = stores.filter(s => (s.name + " " + (s.brand || "") + " " + (s.address || "")).toLowerCase().includes(q));
    }
    if (f.region) stores = stores.filter(s => s.region === f.region);
    if (f.tradeArea) stores = stores.filter(s => s.tradeArea === f.tradeArea);
    if (f.storeType) stores = stores.filter(s => s.storeType === f.storeType);
    stores.sort((a, b) => (a.region || "").localeCompare(b.region || "") || a.name.localeCompare(b.name));

    const cntEl = document.getElementById("st-count");
    if (cntEl) cntEl.textContent = `${stores.length}개 매장`;
    const listEl = document.getElementById("st-list");
    if (!listEl) return;
    if (!stores.length) {
      listEl.innerHTML = '<div class="empty-state">등록된 매장이 없습니다. [+ 매장 등록] 또는 [데이터 가져오기]에서 CSV 업로드로 시작하세요.</div>';
      return;
    }
    listEl.innerHTML = `<div class="table-wrap"><table class="data">
      <tr><th>ID</th><th>매장명</th><th>지점</th><th>지역</th><th>상권</th><th>매장 유형</th>
          <th>제품 수</th><th>링크</th><th>조사일</th><th>마지막 확인</th><th></th></tr>
      ${stores.map(s => `<tr>
        <td>${esc(s.id)}</td>
        <td><b>${esc(s.name)}</b>${sampleBadge(s)}${s.brand ? `<div class="small-note">${esc(s.brand)}</div>` : ""}</td>
        <td>${esc(s.branchName || "-")}</td>
        <td>${esc(s.region || "-")}</td>
        <td>${esc(s.tradeArea || "-")}</td>
        <td>${esc(s.storeType || "-")}</td>
        <td class="num"><span class="link" onclick="Views.products.filterByStore('${s.id}')">${prodCount[s.id] || 0}</span></td>
        <td>${["website", "sns", "mapUrl"].filter(k => s[k]).map(k =>
          `<a class="ext" href="${esc(s[k])}" target="_blank" rel="noopener">${{ website: "홈", sns: "SNS", mapUrl: "지도" }[k]}</a>`).join(" ") || "-"}</td>
        <td>${esc(s.surveyDate || "-")}</td>
        <td>${esc(s.lastChecked || "-")}</td>
        <td style="white-space:nowrap">
          <button class="btn small secondary" onclick="Views.stores.openForm('${s.id}')">수정</button>
          <button class="btn small danger" onclick="Views.stores.remove('${s.id}')">삭제</button>
        </td></tr>`).join("")}
    </table></div>`;
  },

  async openForm(id) {
    const t = APP.taxonomy;
    const s = id ? await DB.get("stores", id) : {};
    openModal(id ? `매장 수정 — ${s.name}` : "매장 등록", `
      <div class="form-grid">
        ${fText("st-name", "매장명", s.name || "", { req: true })}
        ${fText("st-brand", "브랜드명", s.brand || "")}
        ${fText("st-branch", "지점명", s.branchName || "")}
        ${fSelect("st-region", "지역", t.regions, s.region || "", { req: true })}
        ${fSelect("st-area", "상권 유형", t.tradeAreas, s.tradeArea || "", { req: true })}
        ${fSelect("st-type", "매장 유형", t.storeTypes, s.storeType || "")}
        ${fText("st-address", "주소", s.address || "", { full: true })}
        ${fText("st-web", "공식 홈페이지", s.website || "", { type: "url" })}
        ${fText("st-sns", "공식 SNS", s.sns || "", { type: "url" })}
        ${fText("st-map", "지도·플레이스 URL", s.mapUrl || "", { type: "url" })}
        ${fText("st-survey", "조사일", s.surveyDate || today(), { type: "date" })}
        ${fText("st-checked", "마지막 확인일", s.lastChecked || today(), { type: "date" })}
        ${fArea("st-notes", "비고", s.notes || "")}
      </div>`, `
      <button class="btn secondary" onclick="closeModal()">취소</button>
      <button class="btn brown" onclick="Views.stores.save('${id || ""}')">저장</button>`);
  },

  async save(id) {
    const name = gv("st-name");
    if (!name) { toast("매장명은 필수입니다.", true); return; }
    if (!gv("st-region") || !gv("st-area")) { toast("지역과 상권 유형은 필수입니다.", true); return; }

    const existing = id ? await DB.get("stores", id) : null;
    // 중복 후보 확인 (신규 등록 시)
    if (!existing) {
      const all = await DB.getAll("stores");
      const dup = all.find(s => s.name.replace(/\s/g, "") === name.replace(/\s/g, "") &&
        (s.branchName || "") === gv("st-branch"));
      if (dup && !(await new Promise(res => {
        openModal("중복 후보 확인", `<p>같은 이름의 매장이 이미 있습니다: <b>${esc(dup.name)} ${esc(dup.branchName || "")}</b> (${esc(dup.id)})<br>그래도 새로 등록할까요?</p>`,
          `<button class="btn secondary" id="dup-no">취소</button><button class="btn" id="dup-yes">새로 등록</button>`, { small: true, noBackdropClose: true });
        document.getElementById("dup-yes").onclick = () => { closeModal(); res(true); };
        document.getElementById("dup-no").onclick = () => { closeModal(); res(false); };
      }))) return this.openForm();
    }

    const rec = {
      ...(existing || {}),
      id: id || await DB.nextId("store"),
      name, brand: gv("st-brand"), branchName: gv("st-branch"),
      region: gv("st-region"), tradeArea: gv("st-area"), storeType: gv("st-type"),
      address: gv("st-address"), website: gv("st-web"), sns: gv("st-sns"), mapUrl: gv("st-map"),
      surveyDate: gv("st-survey"), lastChecked: gv("st-checked"), notes: gv("st-notes"),
      createdAt: existing ? existing.createdAt : nowIso(), updatedAt: nowIso()
    };
    await DB.put("stores", rec);

    // 매장 정보 변경 시 연결 제품의 표시 정보 동기화
    if (existing) {
      const products = (await DB.getAll("products")).filter(p => p.storeId === rec.id);
      for (const p of products) {
        p.storeName = rec.name; p.branchName = rec.branchName;
        p.region = rec.region; p.tradeArea = rec.tradeArea;
        await DB.put("products", p);
      }
    }
    closeModal();
    toast("매장이 저장되었습니다: " + rec.id);
    this.renderList();
    refreshDataStatus();
  },

  async remove(id) {
    const products = (await DB.getAll("products")).filter(p => p.storeId === id);
    const msg = products.length
      ? `이 매장에 연결된 제품이 ${products.length}건 있습니다. 매장을 삭제해도 제품은 남지만 매장 연결이 끊어집니다. 삭제할까요?`
      : "이 매장을 삭제할까요?";
    if (!(await confirmDialog(msg))) return;
    await DB.del("stores", id);
    for (const p of products) { p.storeId = ""; await DB.put("products", p); }
    toast("삭제되었습니다.");
    this.renderList();
    refreshDataStatus();
  }
};
