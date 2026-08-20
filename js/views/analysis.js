window.Views = window.Views || {};

/* 포화도 및 시장 빈자리 분석 */
Views.analysis = {
  _gradeFilter: "",

  async render(el) {
    const products = await DB.getAll("products");
    const results = saturationAnalysis(products);
    const sampleCnt = products.filter(p => p.isSample).length;
    const grades = ["과포화", "경쟁 높음", "일반적", "제한적 사례", "개발 검토 가능", "데이터 부족", "운영상 비추천"];
    const gradeCounts = countBy(results, r => r.grade);

    el.innerHTML = `
      <div class="view-header">
        <div>
          <div class="view-title">포화도 · 시장 빈자리 분석</div>
          <div class="view-desc">제품 구조(베이스 × 형태 × 제조 구조 × 필링 방식) 단위 집계 · 총 ${results.length}개 구조</div>
        </div>
      </div>

      ${products.length < 30 ? `<div class="card" style="border-color:#d9b944;background:#fffbee">
        <b>⚠ 표본 부족 (현재 제품 ${products.length}건)</b>
        <span class="muted">데이터가 30건 미만이면 아래 등급은 기능 확인용 참고치입니다.
        "사례 없음"은 "전국에 없음"을 뜻하지 않으며, 반드시 <b>현재 수집 데이터 내 미확인</b>으로 해석해야 합니다.</span></div>` : ""}
      ${sampleCnt ? `<div class="card" style="border-color:#d9b944;background:#fffbee">
        <b>⚠ 샘플 데이터 ${sampleCnt}건 포함</b> — 아래 분석에는 가상의 샘플이 섞여 있습니다.</div>` : ""}

      <div class="stat-grid">
        ${grades.map(g => `<div class="stat" style="cursor:pointer" onclick="Views.analysis.setGrade('${g}')">
          <div class="label">${g}</div><div class="value">${gradeCounts[g] || 0}</div></div>`).join("")}
      </div>

      <div class="card small-note">
        등급 판정 기준: 확인 15건 이상 = 과포화 · 8건 이상 = 경쟁 높음 · 4건 이상 = 일반적 ·
        2~3건 = 운영성·최근 판매 여부에 따라 [개발 검토 가능 / 제한적 사례 / 운영상 비추천] ·
        1건 이하 = 데이터 부족.<br>
        사례가 적다는 것만으로 시장 기회로 판단하지 않습니다 — 수요 부족·높은 생산 난도·낮은 보관성이 원인일 수 있으므로
        대중성·운영성·판매 지속성을 함께 확인하세요.
      </div>

      <div class="filter-foot mb8">
        ${this._gradeFilter ? `<span class="badge navy">${esc(this._gradeFilter)}</span>
          <button class="btn small secondary" onclick="Views.analysis.setGrade('')">필터 해제</button>` : ""}
      </div>
      <div id="an-list"></div>`;
    this.renderList(results);
  },

  setGrade(g) {
    this._gradeFilter = this._gradeFilter === g ? "" : g;
    goto("analysis");
  },

  renderList(results) {
    let rows = results;
    if (this._gradeFilter) rows = rows.filter(r => r.grade === this._gradeFilter);
    const el = document.getElementById("an-list");
    if (!rows.length) {
      el.innerHTML = '<div class="empty-state">해당 조건의 제품 구조가 없습니다.</div>';
      return;
    }
    el.innerHTML = `<div class="table-wrap"><table class="data">
      <tr><th>제품 구조</th><th>전체<br>확인</th><th>부산</th><th>해변<br>상권</th><th>최근 6개월<br>판매 확인</th>
          <th>대중성</th><th>평균 운영성<br>(1~5)</th><th>평균 차별성</th><th>데이터<br>신뢰도</th><th>등급</th><th>지역 분포</th></tr>
      ${rows.map(r => `<tr>
        <td><b>${esc(r.key)}</b>
          <div class="small-note">${r.items.slice(0, 3).map(p =>
            `<span class="link" onclick="Views.products.openDetail('${p.id}')">${esc(p.name)}</span>${p.isSample ? " [샘플]" : ""}`).join(" · ")}
            ${r.items.length > 3 ? ` 외 ${r.items.length - 3}건` : ""}</div></td>
        <td class="num">${r.total}</td>
        <td class="num">${r.busan}</td>
        <td class="num">${r.beach}</td>
        <td class="num">${r.recent}</td>
        <td>${esc(r.popularity)}</td>
        <td class="num">${r.avgOps ?? "미입력"}${r.opsWarning ? ' <span class="knockout-flag">▼</span>' : ""}</td>
        <td class="num">${r.avgDiff ?? "미입력"}</td>
        <td class="num">${r.reliability}%<div class="small-note">공식·복수 출처 비율</div></td>
        <td>${gradeBadge(r.grade)}${r.opsWarning && r.grade !== "운영상 비추천" ? '<div class="small-note" style="color:var(--danger)">운영성 주의</div>' : ""}</td>
        <td class="small-note">${sortedEntries(r.regionCounts).map(([k, v]) => `${esc(k)} ${v}`).join(", ")}</td>
      </tr>`).join("")}
    </table></div>`;
  }
};
