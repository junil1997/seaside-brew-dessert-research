window.Views = window.Views || {};

/* 대시보드 */
Views.dashboard = {
  async render(el) {
    const [stores, products, images, candidates] = await Promise.all([
      DB.getAll("stores"), DB.getAll("products"), DB.getAll("images"), DB.getAll("candidates")
    ]);

    const onSale = products.filter(p => p.onSale === "판매중");
    const notOnSale = products.filter(p => p.onSale !== "판매중");
    const prices = products.map(p => Number(p.price)).filter(v => v > 0);
    const avgPrice = prices.length ? Math.round(prices.reduce((s, v) => s + v, 0) / prices.length) : null;
    const sampleCnt = products.filter(p => p.isSample).length;

    const byRegion = countBy(products, p => p.region);
    const byArea = countBy(products, p => p.tradeArea);
    const byBase = countBy(products, p => p.base);
    const byDisplay = countBy(products, p => p.displayType);
    const flavorCombo = countBy(products.filter(p => p.mainFlavor), p => p.mainFlavor + (p.subFlavor ? " + " + p.subFlavor : ""));
    const structCombo = countBy(products, p => structureKey(p));

    // 검수 필요: 추정/미확인
    const needReview = products.filter(p => ["사진·설명 기반 추정", "미확인"].includes(p.verifyStatus) || !p.verifyStatus);
    const noSource = products.filter(p => !p.sourceUrl);
    const recent = [...products].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || "")).slice(0, 8);

    el.innerHTML = `
      <div class="view-header">
        <div>
          <div class="view-title">대시보드</div>
          <div class="view-desc">전국 디저트 시장조사 현황 요약 · 오늘: ${today()}</div>
        </div>
        <div class="view-actions">
          <button class="btn brown" onclick="goto('products')">+ 제품 등록</button>
          <button class="btn" onclick="goto('stores')">+ 매장 등록</button>
        </div>
      </div>

      ${sampleCnt ? `<div class="card" style="border-color:#d9b944;background:#fffbee">
        <b>⚠ 샘플 데이터 ${sampleCnt}건이 포함되어 있습니다.</b>
        <span class="muted">아래 수치는 가상의 검증용 데이터를 포함하므로 실제 시장 판단에 사용하면 안 됩니다.
        [데이터 가져오기·내보내기]에서 샘플을 삭제할 수 있습니다.</span></div>` : ""}

      <div class="stat-grid">
        <div class="stat"><div class="label">조사 매장 수</div><div class="value">${stores.length}</div></div>
        <div class="stat"><div class="label">등록 제품 수</div><div class="value">${products.length}</div>
          ${sampleCnt ? `<div class="sub">샘플 ${sampleCnt} 포함</div>` : ""}</div>
        <div class="stat"><div class="label">현재 판매 확인</div><div class="value">${onSale.length}</div></div>
        <div class="stat"><div class="label">판매종료·미확인</div><div class="value">${notOnSale.length}</div></div>
        <div class="stat"><div class="label">평균 판매가격</div><div class="value" style="font-size:18px">${avgPrice ? fmtPrice(avgPrice) : "-"}</div>
          <div class="sub">가격 입력 ${prices.length}건 기준</div></div>
        <div class="stat"><div class="label">등록 이미지</div><div class="value">${images.length}</div></div>
        <div class="stat"><div class="label">개발 후보</div><div class="value">${candidates.length}</div></div>
        <div class="stat"><div class="label">검수 필요 제품</div><div class="value" style="color:var(--danger)">${needReview.length}</div>
          <div class="sub">추정·미확인 상태</div></div>
        <div class="stat"><div class="label">출처 미입력 제품</div><div class="value" style="color:var(--warn)">${noSource.length}</div></div>
      </div>

      <div class="grid-2">
        <div class="card"><h3>지역별 제품 수</h3>${barList(sortedEntries(byRegion), products.length)}</div>
        <div class="card"><h3>상권별 제품 수</h3>${barList(sortedEntries(byArea), products.length, "brown")}</div>
        <div class="card"><h3>베이스별 제품 수</h3>${barList(sortedEntries(byBase, 10), products.length)}</div>
        <div class="card"><h3>진열 방식 비율 (실온·냉장·주문 제조)</h3>${barList(sortedEntries(byDisplay), products.length, "brown")}</div>
        <div class="card"><h3>반복되는 맛 조합 TOP 8</h3>${barList(sortedEntries(flavorCombo, 8), null)}</div>
        <div class="card"><h3>반복되는 제품 구조 TOP 8</h3>
          <div class="small-note mb8">베이스 × 형태 × 제조 구조 × 필링 방식</div>
          ${barList(sortedEntries(structCombo, 8), null, "brown")}</div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>최근 등록 제품</h3>
          ${recent.length ? `<div class="table-wrap"><table class="data">
            <tr><th>제품명</th><th>매장</th><th>지역</th><th>확인 상태</th></tr>
            ${recent.map(p => `<tr>
              <td><span class="link" onclick="Views.products.openDetail('${p.id}')">${esc(p.name)}</span>${sampleBadge(p)}</td>
              <td>${esc(p.storeName || "-")}</td><td>${esc(p.region || "-")}</td>
              <td>${verifyBadge(p.verifyStatus)}</td></tr>`).join("")}
          </table></div>` : '<div class="muted">등록된 제품이 없습니다.</div>'}
        </div>
        <div class="card">
          <h3>검수가 필요한 제품 (추정·미확인)</h3>
          ${needReview.length ? `<div class="table-wrap"><table class="data">
            <tr><th>제품명</th><th>상태</th><th>출처</th></tr>
            ${needReview.slice(0, 8).map(p => `<tr>
              <td><span class="link" onclick="Views.products.openDetail('${p.id}')">${esc(p.name)}</span>${sampleBadge(p)}</td>
              <td>${verifyBadge(p.verifyStatus)}</td>
              <td>${p.sourceUrl ? `<a class="ext" href="${esc(p.sourceUrl)}" target="_blank" rel="noopener">링크</a>` : '<span class="badge danger">출처 없음</span>'}</td></tr>`).join("")}
          </table></div>
          ${needReview.length > 8 ? `<div class="small-note mt8">외 ${needReview.length - 8}건 — 제품 DB에서 [정보 신뢰도] 필터로 확인</div>` : ""}` :
        '<div class="muted">검수 대기 제품이 없습니다.</div>'}
        </div>
      </div>

      ${products.length === 0 ? `<div class="empty-state">
        <b style="font-size:15px;color:var(--navy)">이 브라우저에는 아직 데이터가 없습니다.</b><br>
        <span class="muted">데이터는 브라우저별로 따로 저장됩니다. 아래 버튼으로 조사 데이터를 불러오세요.</span><br><br>
        <button class="btn brown" onclick="Views.data.loadCollected()">📥 수집한 전국 조사 데이터 불러오기</button><br><br>
        <button class="btn secondary" onclick="goto('stores')">매장 직접 등록</button>
        <button class="btn secondary" onclick="goto('products')">제품 직접 등록</button>
        <button class="btn secondary" onclick="goto('data')">데이터 관리 화면</button>
      </div>` : ""}
    `;
  }
};
