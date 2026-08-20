window.Views = window.Views || {};

/* 디저트 제품 데이터베이스 */
Views.products = {
  _filters: {},

  async render(el) {
    const t = APP.taxonomy;
    const f = this._filters;
    el.innerHTML = `
      <div class="view-header">
        <div>
          <div class="view-title">디저트 제품 데이터베이스</div>
          <div class="view-desc">제품 단위 관리 · 확인된 사실과 추정 정보를 구분해 기록합니다</div>
        </div>
        <div class="view-actions">
          <button class="btn brown" onclick="Views.products.openForm()">+ 제품 등록</button>
          <button class="btn secondary" onclick="Views.products.exportCsv()">목록 CSV 내보내기</button>
        </div>
      </div>
      <div class="filterbar">
        ${fText("pf-q", "검색(제품명·매장·설명)", f.q || "")}
        ${fSelect("pf-region", "지역", t.regions, f.region || "", { emptyLabel: "전체" })}
        ${fSelect("pf-area", "상권", t.tradeAreas, f.tradeArea || "", { emptyLabel: "전체" })}
        ${fSelect("pf-base", "베이스", t.bases, f.base || "", { emptyLabel: "전체" })}
        ${fSelect("pf-shape", "형태", t.shapes, f.shape || "", { emptyLabel: "전체" })}
        ${fSelect("pf-structure", "제조 구조", t.structures, f.structure || "", { emptyLabel: "전체" })}
        ${fSelect("pf-filling", "필링 방식", t.fillingMethods, f.fillingMethod || "", { emptyLabel: "전체" })}
        ${fSelect("pf-surface", "표면 처리", t.surfaces, f.surfaceFinish || "", { emptyLabel: "전체" })}
        ${fSelect("pf-flavor", "주요 맛", t.flavors, f.mainFlavor || "", { emptyLabel: "전체" })}
        ${fSelect("pf-texture", "식감", t.textures, f.texture || "", { emptyLabel: "전체" })}
        ${fSelect("pf-priceband", "가격대", PRICE_BANDS, f.priceband || "", { emptyLabel: "전체" })}
        ${fSelect("pf-display", "진열 방식", t.displayTypes, f.displayType || "", { emptyLabel: "전체" })}
        ${fSelect("pf-onsale", "현재 판매 여부", t.onSaleStates, f.onSale || "", { emptyLabel: "전체" })}
        ${fText("pf-checkedafter", "판매 확인일 이후", f.checkedAfter || "", { type: "date" })}
        ${fSelect("pf-seasonal", "시즌 제품", ["시즌 제품만", "상시 제품만"], f.seasonal || "", { emptyLabel: "전체" })}
        ${fSelect("pf-regional", "지역 한정", ["지역 한정만", "일반 제품만"], f.regional || "", { emptyLabel: "전체" })}
        ${fSelect("pf-takeout", "테이크아웃 적합성", t.levels3, f.takeoutFit || "", { emptyLabel: "전체" })}
        ${fSelect("pf-oem", "OEM 가능성", t.levels3, f.oem || "", { emptyLabel: "전체" })}
        ${fSelect("pf-diff", "제조 난도", t.levels3, f.difficulty || "", { emptyLabel: "전체" })}
        ${fSelect("pf-verify", "정보 신뢰도", t.verifyStatuses, f.verify || "", { emptyLabel: "전체" })}
        ${fSelect("pf-vscore", "비주얼 점수 ≥", ["5", "4", "3", "2", "1"], f.vscore || "", { emptyLabel: "전체" })}
        ${fSelect("pf-dscore", "차별성 점수 ≥", ["5", "4", "3", "2", "1"], f.dscore || "", { emptyLabel: "전체" })}
        ${fSelect("pf-oscore", "운영성 점수 ≥", ["5", "4", "3", "2", "1"], f.oscore || "", { emptyLabel: "전체" })}
        <div class="filter-foot">
          <button class="btn small" onclick="Views.products.applyFilters()">필터 적용</button>
          <button class="btn small secondary" onclick="Views.products.resetFilters()">초기화</button>
          <span class="filter-count" id="pf-count"></span>
        </div>
      </div>
      <div id="p-list"></div>`;
    document.getElementById("pf-q").addEventListener("keydown", e => { if (e.key === "Enter") this.applyFilters(); });
    await this.renderList();
  },

  applyFilters() {
    this._filters = {
      q: gv("pf-q"), region: gv("pf-region"), tradeArea: gv("pf-area"), base: gv("pf-base"),
      shape: gv("pf-shape"), structure: gv("pf-structure"), fillingMethod: gv("pf-filling"),
      surfaceFinish: gv("pf-surface"), mainFlavor: gv("pf-flavor"), texture: gv("pf-texture"),
      priceband: gv("pf-priceband"), displayType: gv("pf-display"), onSale: gv("pf-onsale"),
      checkedAfter: gv("pf-checkedafter"), seasonal: gv("pf-seasonal"), regional: gv("pf-regional"),
      takeoutFit: gv("pf-takeout"), oem: gv("pf-oem"), difficulty: gv("pf-diff"),
      verify: gv("pf-verify"), vscore: gv("pf-vscore"), dscore: gv("pf-dscore"), oscore: gv("pf-oscore")
    };
    this.renderList();
  },
  resetFilters() { this._filters = {}; goto("products"); },
  filterByStore(storeId) { this._filters = { storeId }; goto("products"); },

  async _filtered() {
    const f = this._filters;
    let products = await DB.getAll("products");
    if (f.storeId) products = products.filter(p => p.storeId === f.storeId);
    if (f.q) {
      const q = f.q.toLowerCase();
      products = products.filter(p =>
        (p.name + " " + (p.storeName || "") + " " + (p.description || "") + " " + (p.memo || "")).toLowerCase().includes(q));
    }
    const eq = (key, fkey) => { if (f[fkey || key]) products = products.filter(p => p[key] === f[fkey || key]); };
    eq("region"); eq("tradeArea"); eq("base"); eq("shape"); eq("structure");
    eq("fillingMethod"); eq("surfaceFinish"); eq("mainFlavor"); eq("texture");
    eq("displayType"); eq("onSale"); eq("takeoutFit");
    if (f.oem) products = products.filter(p => p.oemFeasibility === f.oem);
    if (f.difficulty) products = products.filter(p => p.difficulty === f.difficulty);
    if (f.verify) products = products.filter(p => p.verifyStatus === f.verify);
    if (f.priceband) products = products.filter(p => priceBand(p.price) === f.priceband);
    if (f.checkedAfter) products = products.filter(p => p.saleCheckedDate && p.saleCheckedDate >= f.checkedAfter);
    if (f.seasonal === "시즌 제품만") products = products.filter(p => p.isSeasonal);
    if (f.seasonal === "상시 제품만") products = products.filter(p => !p.isSeasonal);
    if (f.regional === "지역 한정만") products = products.filter(p => p.isRegionLimited);
    if (f.regional === "일반 제품만") products = products.filter(p => !p.isRegionLimited);
    if (f.vscore) products = products.filter(p => Number(p.visualScore) >= Number(f.vscore));
    if (f.dscore) products = products.filter(p => Number(p.diffScore) >= Number(f.dscore));
    if (f.oscore) products = products.filter(p => Number(p.opsScore) >= Number(f.oscore));
    return products.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  },

  async renderList() {
    const products = await this._filtered();
    const images = await DB.getAll("images");
    const mainImg = {};
    images.forEach(i => {
      if (!mainImg[i.productId] || i.type === "대표 외관") {
        if (!(mainImg[i.productId] && mainImg[i.productId].type === "대표 외관")) mainImg[i.productId] = i;
      }
    });
    const cntEl = document.getElementById("pf-count");
    if (cntEl) cntEl.textContent = `${products.length}개 제품`;
    const listEl = document.getElementById("p-list");
    if (!listEl) return;
    if (!products.length) {
      listEl.innerHTML = '<div class="empty-state">조건에 맞는 제품이 없습니다.</div>';
      return;
    }
    listEl.innerHTML = `<div class="table-wrap"><table class="data">
      <tr><th>사진</th><th>제품명</th><th>매장</th><th>지역·상권</th><th>가격</th>
          <th>구조 (베이스×형태×구조×필링)</th><th>맛</th><th>진열</th><th>판매</th><th>확인일</th><th>신뢰도</th><th>출처</th><th></th></tr>
      ${products.map(p => `<tr>
        <td>${productThumbHtml(mainImg[p.id])}</td>
        <td><span class="link" onclick="Views.products.openDetail('${p.id}')"><b>${esc(p.name)}</b></span>${sampleBadge(p)}
          <div class="small-note">${esc(p.id)}</div></td>
        <td>${esc(p.storeName || "-")}${p.branchName ? `<div class="small-note">${esc(p.branchName)}</div>` : ""}</td>
        <td>${esc(p.region || "-")}<div class="small-note">${esc(p.tradeArea || "")}</div></td>
        <td class="num">${fmtPrice(p.price)}</td>
        <td>${esc(structureKey(p))}${p.surfaceFinish && p.surfaceFinish !== "없음" ? `<div class="small-note">표면: ${esc(p.surfaceFinish)}</div>` : ""}</td>
        <td>${esc(p.mainFlavor || "-")}${p.subFlavor ? `<div class="small-note">+ ${esc(p.subFlavor)}</div>` : ""}</td>
        <td>${esc(p.displayType || "-")}</td>
        <td>${onSaleBadge(p.onSale)}</td>
        <td>${esc(p.saleCheckedDate || "-")}</td>
        <td>${verifyBadge(p.verifyStatus)}</td>
        <td>${p.sourceUrl ? `<a class="ext" href="${esc(p.sourceUrl)}" target="_blank" rel="noopener">보기</a>` : '<span class="badge danger">없음</span>'}</td>
        <td style="white-space:nowrap">
          <button class="btn small secondary" onclick="goto('compare/${p.id}')">비교</button>
          <button class="btn small secondary" onclick="Views.products.openForm('${p.id}')">수정</button>
          <button class="btn small danger" onclick="Views.products.remove('${p.id}')">삭제</button>
        </td></tr>`).join("")}
    </table></div>`;
  },

  /* ---------- 등록/수정 폼 ---------- */
  async openForm(id, prefill) {
    const t = APP.taxonomy;
    const p = id ? await DB.get("products", id) : (prefill || {});
    const stores = await DB.getAll("stores");
    const storeOpts = stores.map(s => `${s.id}|${s.name}${s.branchName ? " " + s.branchName : ""}`);
    const curStore = p.storeId ? storeOpts.find(o => o.startsWith(p.storeId + "|")) || "" : "";

    openModal(id ? `제품 수정 — ${p.name}` : "제품 등록", `
      <fieldset class="group"><legend>기본 정보</legend>
      <div class="form-grid">
        ${fText("pd-name", "제품명", p.name || "", { req: true })}
        ${fSelect("pd-store", "매장 선택", storeOpts, curStore, { req: true, hint: "매장이 없으면 먼저 매장 DB에서 등록", full: false })}
        ${fSelect("pd-onsale", "현재 판매 여부", t.onSaleStates, p.onSale || "미확인", { allowEmpty: false })}
        ${fText("pd-checked", "판매 확인일", p.saleCheckedDate || today(), { type: "date" })}
        ${fText("pd-price", "가격(원)", p.price ?? "", { type: "number" })}
        ${fCheck("pd-seasonal", "시즌 제품", !!p.isSeasonal)}
        ${fCheck("pd-regional", "지역 한정", !!p.isRegionLimited)}
        ${fArea("pd-desc", "제품 설명", p.description || "")}
      </div></fieldset>

      <fieldset class="group"><legend>제품 구조 분류 — 베이스 × 형태 × 제조 구조 × 필링 × 표면 × 식감</legend>
      <div class="form-grid">
        ${fSelect("pd-base", "베이스 빵·디저트 원형", t.bases, p.base || "", { req: true })}
        ${fSelect("pd-shape", "형태", t.shapes, p.shape || "")}
        ${fSelect("pd-structure", "제조 구조", t.structures, p.structure || "")}
        ${fSelect("pd-filling", "필링 방식", t.fillingMethods, p.fillingMethod || "")}
        ${fSelect("pd-surface", "표면 처리", t.surfaces, p.surfaceFinish || "")}
        ${fSelect("pd-texture", "식감", t.textures, p.texture || "")}
        ${fSelect("pd-eating", "먹는 방식", t.eatingMethods, p.eatingMethod || "")}
        ${fSelect("pd-flavor1", "주요 맛", t.flavors, p.mainFlavor || "")}
        ${fSelect("pd-flavor2", "보조 맛", t.flavors, p.subFlavor || "")}
        ${fSelect("pd-color", "색상", t.colors, p.color || "")}
      </div></fieldset>

      <fieldset class="group"><legend>운영 정보 (확인되지 않은 항목은 '추정'이 붙은 값 선택)</legend>
      <div class="form-grid">
        ${fSelect("pd-display", "진열 방식", t.displayTypes, p.displayType || "")}
        ${fSelect("pd-storage", "예상 보관 조건", t.storageConds, p.storageCond || "")}
        ${fSelect("pd-packaging", "포장 방식", t.packagings, p.packaging || "")}
        ${fSelect("pd-takeout", "테이크아웃 적합성", t.levels3, p.takeoutFit || "")}
        ${fSelect("pd-flavorext", "맛 확장 가능성", t.levels3, p.flavorExt || "")}
        ${fSelect("pd-oem", "OEM 가능성", t.levels3, p.oemFeasibility || "")}
        ${fSelect("pd-difficulty", "제조 난도", t.levels3, p.difficulty || "")}
      </div></fieldset>

      <fieldset class="group"><legend>평가 점수 (1~5)</legend>
      <div class="form-grid">
        ${fSelect("pd-vscore", "비주얼 점수", ["1", "2", "3", "4", "5"], p.visualScore ? String(p.visualScore) : "")}
        ${fSelect("pd-dscore", "차별성 점수", ["1", "2", "3", "4", "5"], p.diffScore ? String(p.diffScore) : "")}
        ${fSelect("pd-oscore", "운영성 점수", ["1", "2", "3", "4", "5"], p.opsScore ? String(p.opsScore) : "")}
      </div></fieldset>

      <fieldset class="group"><legend>분석 메모</legend>
      <div class="form-grid">
        ${fArea("pd-visual", "비주얼 특징", p.visualFeature || "", { full: false })}
        ${fArea("pd-structdiff", "구조적 차별점", p.structuralDiff || "", { full: false })}
        ${fArea("pd-issues", "예상 문제점", p.expectedIssues || "", { full: false })}
        ${fArea("pd-memo", "조사자 메모", p.memo || "", { full: false })}
      </div></fieldset>

      <fieldset class="group"><legend>출처·신뢰도 <span class="small-note">— "검색 결과 없음"은 존재하지 않음의 근거가 아닙니다. 미확인은 미확인으로 기록.</span></legend>
      <div class="form-grid">
        ${fSelect("pd-verify", "정보 확인 상태", t.verifyStatuses, p.verifyStatus || "미확인", { allowEmpty: false, req: true })}
        ${fSelect("pd-srctype", "출처 유형", t.sourceTypes, p.sourceType || "")}
        ${fText("pd-srcurl", "출처 URL", p.sourceUrl || "", { type: "url" })}
        ${fText("pd-srcdate", "출처 확인일", p.sourceCheckedDate || today(), { type: "date" })}
      </div></fieldset>`, `
      <button class="btn secondary" onclick="closeModal()">취소</button>
      <button class="btn brown" onclick="Views.products.save('${id || ""}')">저장</button>`);
  },

  async save(id) {
    if (!gv("pd-name")) { toast("제품명은 필수입니다.", true); return; }
    const storeVal = gv("pd-store");
    if (!storeVal) { toast("매장을 선택하세요. 매장이 없으면 매장 DB에서 먼저 등록하세요.", true); return; }
    if (!gv("pd-base")) { toast("베이스는 필수입니다.", true); return; }
    const storeId = storeVal.split("|")[0];
    const store = await DB.get("stores", storeId);
    const existing = id ? await DB.get("products", id) : null;

    // 중복 후보 확인
    if (!existing) {
      const all = await DB.getAll("products");
      const dup = all.find(p => p.name.replace(/\s/g, "") === gv("pd-name").replace(/\s/g, "") && p.storeId === storeId);
      if (dup) toast(`주의: 같은 매장에 같은 이름의 제품(${dup.id})이 이미 있습니다. 중복이면 데이터 관리에서 병합하세요.`);
    }

    const rec = {
      ...(existing || {}),
      id: id || await DB.nextId("product"),
      name: gv("pd-name"),
      storeId, storeName: store ? store.name : "", branchName: store ? store.branchName : "",
      region: store ? store.region : "", tradeArea: store ? store.tradeArea : "",
      onSale: gv("pd-onsale"), saleCheckedDate: gv("pd-checked"), price: gvNum("pd-price"),
      description: gv("pd-desc"),
      base: gv("pd-base"), shape: gv("pd-shape"), structure: gv("pd-structure"),
      fillingMethod: gv("pd-filling"), surfaceFinish: gv("pd-surface"), texture: gv("pd-texture"),
      eatingMethod: gv("pd-eating"), mainFlavor: gv("pd-flavor1"), subFlavor: gv("pd-flavor2"), color: gv("pd-color"),
      displayType: gv("pd-display"), storageCond: gv("pd-storage"), packaging: gv("pd-packaging"),
      takeoutFit: gv("pd-takeout"), flavorExt: gv("pd-flavorext"), oemFeasibility: gv("pd-oem"), difficulty: gv("pd-difficulty"),
      visualScore: gvNum("pd-vscore"), diffScore: gvNum("pd-dscore"), opsScore: gvNum("pd-oscore"),
      visualFeature: gv("pd-visual"), structuralDiff: gv("pd-structdiff"),
      expectedIssues: gv("pd-issues"), memo: gv("pd-memo"),
      isSeasonal: gvChk("pd-seasonal"), isRegionLimited: gvChk("pd-regional"),
      verifyStatus: gv("pd-verify"), sourceType: gv("pd-srctype"), sourceUrl: gv("pd-srcurl"), sourceCheckedDate: gv("pd-srcdate"),
      createdAt: existing ? existing.createdAt : nowIso(), updatedAt: nowIso()
    };
    await DB.put("products", rec);
    closeModal();
    toast("제품이 저장되었습니다: " + rec.id);
    if (document.getElementById("p-list")) this.renderList();
    refreshDataStatus();
  },

  async remove(id) {
    if (!(await confirmDialog("이 제품과 연결된 이미지 정보를 함께 삭제합니다. 계속할까요?"))) return;
    await DB.del("products", id);
    const imgs = await DB.imagesByProduct(id);
    for (const i of imgs) await DB.del("images", i.id);
    toast("삭제되었습니다.");
    if (document.getElementById("p-list")) this.renderList();
    refreshDataStatus();
  },

  /* ---------- 상세 보기 (사진·출처 포함) ---------- */
  async openDetail(id) {
    const p = await DB.get("products", id);
    if (!p) { toast("제품을 찾을 수 없습니다.", true); return; }
    const imgs = await DB.imagesByProduct(id);
    const t = APP.taxonomy;

    const row = (label, val, extraHtml) =>
      `<tr><th style="width:140px;background:#f4efe3;color:var(--ink);position:static">${esc(label)}</th><td>${extraHtml || esc(val || "-")}</td></tr>`;

    openModal(`제품 상세 — ${p.name}`, `
      <div class="mb8">${sampleBadge(p)} ${onSaleBadge(p.onSale)} ${verifyBadge(p.verifyStatus)}
        ${p.isSeasonal ? '<span class="badge brown">시즌</span>' : ""}
        ${p.isRegionLimited ? '<span class="badge navy">지역 한정</span>' : ""}</div>
      <div class="grid-2">
        <div>
          <table class="data" style="font-size:12px">
            ${row("제품 ID", p.id)}
            ${row("매장", (p.storeName || "-") + (p.branchName ? " " + p.branchName : ""))}
            ${row("지역 · 상권", (p.region || "-") + " · " + (p.tradeArea || "-"))}
            ${row("가격", fmtPrice(p.price) + " (" + priceBand(p.price) + ")")}
            ${row("판매 확인일", p.saleCheckedDate)}
            ${row("제품 포맷", structureKey(p) + (p.surfaceFinish ? " × " + p.surfaceFinish : "") + (p.texture ? " × " + p.texture : "") + (p.eatingMethod ? " × " + p.eatingMethod : ""))}
            ${row("맛", (p.mainFlavor || "-") + (p.subFlavor ? " + " + p.subFlavor : ""))}
            ${row("색상", p.color)}
            ${row("진열 · 보관", (p.displayType || "-") + " · " + (p.storageCond || "미확인"))}
            ${row("포장 · 테이크아웃", (p.packaging || "-") + " · 테이크아웃 " + (p.takeoutFit || "-"))}
            ${row("맛 확장·OEM·난도", `확장 ${p.flavorExt || "-"} · OEM ${p.oemFeasibility || "-"} · 난도 ${p.difficulty || "-"}`)}
            ${row("점수", `비주얼 ${p.visualScore || "-"} · 차별성 ${p.diffScore || "-"} · 운영성 ${p.opsScore || "-"}`)}
          </table>
        </div>
        <div>
          <table class="data" style="font-size:12px">
            ${row("제품 설명", p.description)}
            ${row("비주얼 특징", p.visualFeature)}
            ${row("구조적 차별점", p.structuralDiff)}
            ${row("예상 문제점", p.expectedIssues)}
            ${row("조사자 메모", p.memo)}
            ${row("출처", "", p.sourceUrl
              ? `<a class="ext" href="${esc(p.sourceUrl)}" target="_blank" rel="noopener">${esc(p.sourceUrl)}</a>
                 <div class="small-note">${esc(p.sourceType || "-")} · 확인일 ${esc(p.sourceCheckedDate || "-")}</div>`
              : '<span class="badge danger">출처 미입력</span>')}
          </table>
          <div class="small-note mt8">보관 조건·실온 진열 가능 여부 등 '추정' 표기가 붙은 정보는 확인된 사실이 아닙니다.</div>
        </div>
      </div>

      <h4 style="color:var(--brown);margin:14px 0 8px">사진 및 출처 (${imgs.length})</h4>
      <div class="img-grid">
        ${imgs.map(i => `
          <div class="img-card">
            ${(i.dataUrl || i.imageUrl)
              ? `<img class="thumb" src="${esc(i.dataUrl || i.imageUrl)}" alt="" onerror="this.outerHTML='<div class=&quot;noimg&quot;>이미지 로드 실패</div>'">`
              : `<div class="noimg">이미지 미확보</div>`}
            <div class="meta">
              <b>${esc(i.type || "-")}</b> ${i.uploaded ? '<span class="badge gray">직접 업로드</span>' : ""}<br>
              ${i.author ? esc(i.author) + "<br>" : ""}
              ${i.postUrl ? `<a href="${esc(i.postUrl)}" target="_blank" rel="noopener">원본 게시물</a><br>` : ""}
              ${i.imageUrl && !i.dataUrl ? `<a href="${esc(i.imageUrl)}" target="_blank" rel="noopener">원본 이미지</a><br>` : ""}
              확인일 ${esc(i.checkedDate || "-")}<br>
              ${i.desc ? esc(i.desc) + "<br>" : ""}
              ${i.rightsNote ? `<span style="color:var(--brown)">권한: ${esc(i.rightsNote)}</span><br>` : ""}
              <button class="btn small danger mt8" onclick="Views.products.removeImage('${i.id}','${p.id}')">삭제</button>
            </div>
          </div>`).join("")}
        ${!imgs.length ? '<div class="muted">등록된 이미지가 없습니다 — 이미지 미확보 상태로 표시됩니다.</div>' : ""}
      </div>

      <fieldset class="group mt16"><legend>이미지 추가</legend>
        <div class="form-grid">
          ${fSelect("im-type", "이미지 유형", t.imageTypes, "", { allowEmpty: false })}
          ${fText("im-url", "원본 이미지 URL", "", { type: "url", hint: "외부 이미지는 복제하지 않고 링크로 참조합니다" })}
          ${fText("im-post", "원본 게시물 URL", "", { type: "url" })}
          ${fText("im-author", "매장·작성자명", "")}
          ${fText("im-date", "확인 날짜", today(), { type: "date" })}
          ${fText("im-desc", "이미지 설명", "")}
          ${fText("im-rights", "사용 권한·사용 범위 메모", "", { placeholder: "예: 내부 조사용만, 공식 보도자료, 사용 허락 받음" })}
          <div class="field"><label>로컬 이미지 업로드</label><input type="file" id="im-file" accept="image/*"></div>
        </div>
        <div class="small-note">외부 이미지의 무단 복제·출처 제거 금지. 대외 보고서에는 공식 이미지 또는 사용 가능 이미지를 우선 사용하세요.</div>
        <button class="btn brown small mt8" onclick="Views.products.addImage('${p.id}')">이미지 등록</button>
      </fieldset>`, `
      <button class="btn secondary" onclick="closeModal()">닫기</button>
      <button class="btn secondary" onclick="goto('compare/${p.id}');closeModal()">유사제품 비교</button>
      <button class="btn brown" onclick="Views.products.openForm('${p.id}')">수정</button>`);
  },

  async addImage(productId) {
    const fileEl = document.getElementById("im-file");
    const file = fileEl && fileEl.files[0];
    const imageUrl = gv("im-url");
    if (!file && !imageUrl) { toast("이미지 URL을 입력하거나 파일을 업로드하세요.", true); return; }
    let dataUrl = null;
    if (file) {
      if (file.size > 3 * 1024 * 1024) { toast("이미지는 3MB 이하로 업로드하세요.", true); return; }
      dataUrl = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result);
        r.onerror = rej;
        r.readAsDataURL(file);
      });
    }
    const product = await DB.get("products", productId);
    const rec = {
      id: await DB.nextId("image"), productId,
      type: gv("im-type"), imageUrl, postUrl: gv("im-post"),
      author: gv("im-author"), checkedDate: gv("im-date"), desc: gv("im-desc"),
      rightsNote: gv("im-rights"), uploaded: !!file, dataUrl,
      isSample: !!(product && product.isSample), createdAt: nowIso()
    };
    await DB.put("images", rec);
    toast("이미지가 등록되었습니다.");
    this.openDetail(productId);
  },

  async removeImage(imageId, productId) {
    if (!(await confirmDialog("이 이미지 기록을 삭제할까요?"))) return;
    await DB.del("images", imageId);
    this.openDetail(productId);
  },

  async exportCsv() {
    const products = await this._filtered();
    const headers = ["제품ID", "제품명", "매장명", "지점명", "지역", "상권 유형", "현재 판매 여부", "판매 확인일", "가격",
      "베이스", "형태", "제조 구조", "필링 방식", "표면 처리", "식감", "먹는 방식", "주요 맛", "보조 맛", "색상",
      "진열 방식", "예상 보관 조건", "포장 방식", "테이크아웃 적합성", "시즌 제품", "지역 한정",
      "맛 확장 가능성", "OEM 가능성", "제조 난도", "비주얼 점수", "차별성 점수", "운영성 점수",
      "제품 설명", "비주얼 특징", "구조적 차별점", "예상 문제점", "조사자 메모",
      "정보 확인 상태", "출처 유형", "출처 URL", "출처 확인일", "샘플 여부"];
    const rows = [headers].concat(products.map(p => [
      p.id, p.name, p.storeName, p.branchName, p.region, p.tradeArea, p.onSale, p.saleCheckedDate, p.price,
      p.base, p.shape, p.structure, p.fillingMethod, p.surfaceFinish, p.texture, p.eatingMethod, p.mainFlavor, p.subFlavor, p.color,
      p.displayType, p.storageCond, p.packaging, p.takeoutFit, p.isSeasonal ? "Y" : "", p.isRegionLimited ? "Y" : "",
      p.flavorExt, p.oemFeasibility, p.difficulty, p.visualScore, p.diffScore, p.opsScore,
      p.description, p.visualFeature, p.structuralDiff, p.expectedIssues, p.memo,
      p.verifyStatus, p.sourceType, p.sourceUrl, p.sourceCheckedDate, p.isSample ? "샘플" : ""
    ]));
    downloadFile(`제품목록_${today()}.csv`, csvStringify(rows), "text/csv");
    toast("CSV 파일을 내려받았습니다.");
  }
};
