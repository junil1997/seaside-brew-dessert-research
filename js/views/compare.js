window.Views = window.Views || {};

/* 유사제품 비교 */
Views.compare = {
  async render(el, param) {
    const products = await DB.getAll("products");
    const options = products.map(p => `${p.id}|${p.name} (${p.storeName || "매장 미상"})`);
    const current = param ? options.find(o => o.startsWith(param + "|")) || "" : "";

    el.innerHTML = `
      <div class="view-header">
        <div>
          <div class="view-title">유사제품 비교</div>
          <div class="view-desc">기준 제품을 선택하면 베이스·형태·구조·필링·맛·상권·가격 기준으로 유사도를 계산합니다</div>
        </div>
      </div>
      <div class="card">
        <div class="form-grid">
          ${fSelect("cmp-target", "기준 제품", options, current, { emptyLabel: "- 제품 선택 -", full: true })}
        </div>
        <button class="btn brown mt8" onclick="Views.compare.run()">유사제품 찾기</button>
      </div>
      <div id="cmp-result">
        ${products.length ? "" : '<div class="empty-state">제품이 없습니다. 제품 DB에서 먼저 등록하세요.</div>'}
      </div>`;
    if (param && current) await this.run();
  },

  async run() {
    const val = gv("cmp-target");
    if (!val) { toast("기준 제품을 선택하세요.", true); return; }
    const targetId = val.split("|")[0];
    const products = await DB.getAll("products");
    const target = products.find(p => p.id === targetId);
    const images = await DB.getAll("images");
    const mainImg = {};
    images.forEach(i => {
      if (!mainImg[i.productId] || i.type === "대표 외관") {
        if (!(mainImg[i.productId] && mainImg[i.productId].type === "대표 외관")) mainImg[i.productId] = i;
      }
    });

    const results = products
      .filter(p => p.id !== targetId)
      .map(p => ({ p, sim: similarityScore(target, p) }))
      .sort((a, b) => b.sim.score - a.sim.score)
      .slice(0, 12);

    const cardHtml = (p, sim, isTarget) => `
      <div class="card" style="${isTarget ? "border:2px solid var(--brown);" : ""}margin-bottom:0">
        ${isTarget ? '<div class="badge brown mb8">기준 제품</div>' : `
          <div class="score-row" style="margin-bottom:4px">
            <b style="color:var(--navy);font-size:16px">유사도 ${sim.score}점</b>
          </div>
          <div class="sim-bar mb8"><div style="width:${sim.score}%"></div></div>`}
        <div style="display:flex;gap:10px;align-items:flex-start">
          ${productThumbHtml(mainImg[p.id])}
          <div>
            <b><span class="link" onclick="Views.products.openDetail('${p.id}')">${esc(p.name)}</span></b>${sampleBadge(p)}
            <div class="small-note">${esc(p.storeName || "-")}${p.branchName ? " " + esc(p.branchName) : ""}</div>
          </div>
        </div>
        <table class="data mt8" style="font-size:11.5px">
          <tr><td style="width:80px;background:#f4efe3">지역·상권</td><td>${esc(p.region || "-")} · ${esc(p.tradeArea || "-")}</td></tr>
          <tr><td style="background:#f4efe3">가격</td><td>${fmtPrice(p.price)}</td></tr>
          <tr><td style="background:#f4efe3">구조</td><td>${esc(structureKey(p))}</td></tr>
          <tr><td style="background:#f4efe3">맛</td><td>${esc(p.mainFlavor || "-")}${p.subFlavor ? " + " + esc(p.subFlavor) : ""}</td></tr>
          <tr><td style="background:#f4efe3">진열</td><td>${esc(p.displayType || "-")}</td></tr>
          <tr><td style="background:#f4efe3">판매 확인</td><td>${onSaleBadge(p.onSale)} ${esc(p.saleCheckedDate || "")}</td></tr>
          <tr><td style="background:#f4efe3">출처</td><td>${p.sourceUrl ? `<a class="ext" href="${esc(p.sourceUrl)}" target="_blank" rel="noopener">보기</a>` : "없음"} ${verifyBadge(p.verifyStatus)}</td></tr>
          ${!isTarget ? `<tr><td style="background:#f4efe3">공통점</td><td>${sim.reasons.length ? sim.reasons.map(esc).join(", ") : "-"}</td></tr>
          <tr><td style="background:#f4efe3">차이점</td><td>${sim.diffs.length ? sim.diffs.map(esc).join("<br>") : "구조 요소 대부분 동일"}</td></tr>` : ""}
        </table>
      </div>`;

    document.getElementById("cmp-result").innerHTML = `
      <div class="compare-grid mb16">
        ${cardHtml(target, null, true)}
        ${results.map(r => cardHtml(r.p, r.sim, false)).join("")}
      </div>
      ${!results.length ? '<div class="empty-state">비교할 다른 제품이 없습니다.</div>' : `
      <div class="card small-note">
        유사도 산정 기준: 베이스 25 · 제조 구조 20 · 필링 방식 15 · 형태 10 · 맛 10~15 · 표면 5 · 상권 5 · 가격대(±20%) 5 · 진열 5.
        유사도는 수집 데이터 안에서의 상대 비교이며, 데이터에 없는 제품과의 유사성은 판단할 수 없습니다.
      </div>`}`;
  }
};
