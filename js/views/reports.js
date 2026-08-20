window.Views = window.Views || {};

/* 자동 보고서 6종 */
Views.reports = {
  _current: "r1",

  async render(el, param) {
    if (param) this._current = param;
    const tabs = [
      ["r1", "1. 전국 시장 현황"], ["r2", "2. 해변 상권 비교"], ["r3", "3. 과포화·제외 대상"],
      ["r4", "4. 시장 빈자리"], ["r5", "5. 개발 후보"], ["r6", "6. 최종 상위 3개"]
    ];
    el.innerHTML = `
      <div class="view-header">
        <div>
          <div class="view-title">자동 보고서</div>
          <div class="view-desc">저장된 데이터 기준 자동 생성 · 모든 보고서에 조사일·출처·확인 상태·데이터 한계 표시</div>
        </div>
        <div class="view-actions">
          <button class="btn secondary" onclick="window.print()">인쇄 · PDF 저장</button>
          <button class="btn" onclick="Views.reports.downloadHtml()">HTML 파일로 내보내기</button>
        </div>
      </div>
      <div class="view-actions mb16">
        ${tabs.map(([k, label]) =>
          `<button class="btn small ${this._current === k ? "brown" : "secondary"}" onclick="goto('reports/${k}')">${label}</button>`).join("")}
      </div>
      <div id="report-body"><div class="muted">생성 중…</div></div>`;
    document.getElementById("report-body").innerHTML = await this.build(this._current);
  },

  async _data() {
    const [stores, products, candidates] = await Promise.all([
      DB.getAll("stores"), DB.getAll("products"), DB.getAll("candidates")
    ]);
    return { stores, products, candidates };
  },

  _metaBlock(products) {
    const dates = products.map(p => p.saleCheckedDate).filter(Boolean).sort();
    const sampleCnt = products.filter(p => p.isSample).length;
    const byVerify = countBy(products, p => p.verifyStatus || "미확인");
    return `
      <div class="report-meta">
        보고서 생성일: ${today()} ·
        조사 기간(판매 확인일 기준): ${dates.length ? `${dates[0]} ~ ${dates[dates.length - 1]}` : "데이터 없음"} ·
        확인 상태 분포: ${sortedEntries(byVerify).map(([k, v]) => `${esc(k)} ${v}건`).join(", ") || "-"}
        ${sampleCnt ? `<br><b style="color:#a63d2f">⚠ 샘플(가상) 데이터 ${sampleCnt}건 포함 — 실제 시장 판단에 사용 금지</b>` : ""}
      </div>`;
  },
  _limitBlock(products, extra = "") {
    const noSrc = products.filter(p => !p.sourceUrl).length;
    const est = products.filter(p => ["사진·설명 기반 추정", "미확인"].includes(p.verifyStatus)).length;
    return `
      <div class="report-limits">
        <b>데이터 한계</b> — 본 보고서는 수집된 데이터 안에서만 유효합니다.
        수집되지 않은 제품은 "전국에 없음"이 아니라 <b>현재 수집 데이터 내 미확인</b>입니다.
        출처 미입력 ${noSrc}건, 추정·미확인 상태 ${est}건이 포함되어 있으며,
        보관 조건·실온 진열 가능 시간 등 '추정' 표기 항목은 확인된 사실이 아닙니다. ${extra}
      </div>`;
  },

  async build(key) {
    const { stores, products, candidates } = await this._data();
    if (!products.length && key !== "r5" && key !== "r6") {
      return '<div class="empty-state">제품 데이터가 없어 보고서를 생성할 수 없습니다.</div>';
    }
    switch (key) {
      case "r1": return this.r1(stores, products);
      case "r2": return this.r2(products);
      case "r3": return this.r3(products);
      case "r4": return this.r4(products);
      case "r5": return this.r5(candidates, products);
      case "r6": return this.r6(candidates);
      default: return "";
    }
  },

  /* 보고서 1: 전국 디저트 시장 현황 */
  r1(stores, products) {
    const prices = products.map(p => Number(p.price)).filter(v => v > 0);
    const bands = countBy(products, p => priceBand(p.price));
    const flavorCombo = countBy(products.filter(p => p.mainFlavor), p => p.mainFlavor + (p.subFlavor ? " + " + p.subFlavor : ""));
    const structCombo = countBy(products, p => structureKey(p));
    return `
      <div class="report-section">
        <h2>보고서 1 — 전국 디저트 시장 현황</h2>
        ${this._metaBlock(products)}
        <h3>조사 범위</h3>
        <p>조사 매장 ${stores.length}개 · 등록 제품 ${products.length}건 ·
          판매중 확인 ${products.filter(p => p.onSale === "판매중").length}건 ·
          판매종료·미확인 ${products.filter(p => p.onSale !== "판매중").length}건 ·
          평균 가격 ${prices.length ? fmtPrice(Math.round(prices.reduce((a, b) => a + b, 0) / prices.length)) : "-"} (입력 ${prices.length}건 기준)</p>
        <div class="grid-2">
          <div><h3>지역별 제품 분포</h3>${barList(sortedEntries(countBy(products, p => p.region)), products.length)}</div>
          <div><h3>상권별 제품 분포</h3>${barList(sortedEntries(countBy(products, p => p.tradeArea)), products.length, "brown")}</div>
          <div><h3>베이스별 분포</h3>${barList(sortedEntries(countBy(products, p => p.base), 12), products.length)}</div>
          <div><h3>형태별 분포</h3>${barList(sortedEntries(countBy(products, p => p.shape), 12), products.length, "brown")}</div>
          <div><h3>가격대 분포</h3>${barList(PRICE_BANDS.map(b => [b, bands[b] || 0]).filter(e => e[1]), products.length)}</div>
          <div><h3>진열 방식 비율 (실온·냉장·주문 제조)</h3>${barList(sortedEntries(countBy(products, p => p.displayType)), products.length, "brown")}</div>
        </div>
        <h3>반복적으로 나타나는 맛 조합 (상위 10)</h3>
        ${barList(sortedEntries(flavorCombo, 10), null)}
        <h3>반복적으로 나타나는 제품 구조 (상위 10)</h3>
        ${barList(sortedEntries(structCombo, 10), null, "brown")}
        ${this._limitBlock(products)}
      </div>`;
  },

  /* 보고서 2: 해변 관광상권 비교 */
  r2(products) {
    const AREAS = [
      { label: "부산 (광안리·해운대 등)", match: p => p.region === "부산" },
      { label: "강원 (강릉·속초 등)", match: p => p.region === "강원" },
      { label: "제주", match: p => p.region === "제주" },
      { label: "광주·전라 (여수 등)", match: p => p.region === "광주·전라" },
      { label: "대구·경북 (포항 등)", match: p => p.region === "대구·경북" },
      { label: "울산·경남 (거제·통영 등)", match: p => p.region === "울산·경남" },
      { label: "경기·인천 (인천 해변권)", match: p => p.region === "경기·인천" }
    ];
    const beach = products.filter(p => p.tradeArea === "해변 관광상권");
    const rows = AREAS.map(a => {
      const items = beach.filter(a.match);
      const prices = items.map(p => Number(p.price)).filter(v => v > 0);
      const top = sortedEntries(countBy(items, p => p.base), 2).map(e => e[0]).join(", ");
      const cnt3 = (key, val) => items.filter(p => p[key] === val).length;
      return { a, items, prices, top, cnt3 };
    });
    return `
      <div class="report-section">
        <h2>보고서 2 — 해변 관광상권 비교</h2>
        ${this._metaBlock(beach)}
        <p class="muted">상권 유형이 "해변 관광상권"인 제품 ${beach.length}건 기준.
          세부 지구(광안리·해운대 등) 구분은 매장 주소·비고를 참고하십시오. 지역 필드는 광역 단위로 기록됩니다.</p>
        <div class="table-wrap"><table class="data">
          <tr><th>비교 지역</th><th>제품 수</th><th>대표 베이스</th><th>평균가</th>
              <th>테이크아웃 상</th><th>실온 진열</th><th>지역 한정 제품<br>(지역성 표현)</th><th>시즌 제품</th></tr>
          ${rows.map(({ a, items, prices, top, cnt3 }) => `<tr>
            <td><b>${esc(a.label)}</b></td>
            <td class="num">${items.length}</td>
            <td>${top || "-"}</td>
            <td class="num">${prices.length ? fmtPrice(Math.round(prices.reduce((x, y) => x + y, 0) / prices.length)) : "-"}</td>
            <td class="num">${cnt3("takeoutFit", "상")}</td>
            <td class="num">${items.filter(p => p.displayType === "실온 진열").length}</td>
            <td class="num">${items.filter(p => p.isRegionLimited).length}</td>
            <td class="num">${items.filter(p => p.isSeasonal).length}</td>
          </tr>`).join("")}
        </table></div>
        <h3>지역별 대표 제품 (확인일 최신순 3건)</h3>
        ${rows.filter(r => r.items.length).map(({ a, items }) => `
          <h4 style="color:var(--brown);margin:10px 0 4px">${esc(a.label)}</h4>
          <ul style="margin-left:18px;font-size:12.5px">
            ${[...items].sort((x, y) => (y.saleCheckedDate || "").localeCompare(x.saleCheckedDate || "")).slice(0, 3).map(p =>
              `<li>${esc(p.name)}${p.isSample ? " <b>[샘플]</b>" : ""} — ${esc(p.storeName || "")} · ${fmtPrice(p.price)} ·
               ${esc(p.displayType || "-")} · 확인 ${esc(p.saleCheckedDate || "-")} · ${esc(p.verifyStatus || "미확인")}</li>`).join("")}
          </ul>`).join("") || '<p class="muted">해변 관광상권 제품이 없습니다.</p>'}
        <p class="muted">관광객 의존도·지역 고객 재구매 가능성·패키지 활용도는 정량 필드가 없어 제품별 조사자 메모를 근거로 평가하십시오.</p>
        ${this._limitBlock(beach)}
      </div>`;
  },

  /* 보고서 3: 과포화 및 제외 대상 */
  r3(products) {
    const results = saturationAnalysis(products);
    const saturated = results.filter(r => ["과포화", "경쟁 높음"].includes(r.grade));
    const lowDiff = results.filter(r => r.total >= 3 && r.avgDiff !== null && r.avgDiff <= 2);
    const photoOnly = products.filter(p => Number(p.visualScore) >= 4 && Number(p.opsScore) <= 2);
    const opsBad = results.filter(r => r.opsWarning);
    return `
      <div class="report-section">
        <h2>보고서 3 — 과포화 및 제외 대상</h2>
        ${this._metaBlock(products)}
        <h3>전국적으로 반복되는 제품 구조 (과포화·경쟁 높음)</h3>
        ${saturated.length ? `<div class="table-wrap"><table class="data">
          <tr><th>구조</th><th>확인 건수</th><th>부산</th><th>해변 상권</th><th>등급</th></tr>
          ${saturated.map(r => `<tr><td>${esc(r.key)}</td><td class="num">${r.total}</td>
            <td class="num">${r.busan}</td><td class="num">${r.beach}</td><td>${gradeBadge(r.grade)}</td></tr>`).join("")}
        </table></div>` : '<p class="muted">현재 데이터에서 과포화 기준(8건 이상)에 도달한 구조가 없습니다. 표본이 적을수록 이 결과는 의미가 약합니다.</p>'}
        <h3>판매 사례는 있으나 차별성이 낮은 구조 (평균 차별성 ≤ 2)</h3>
        ${lowDiff.length ? `<ul style="margin-left:18px">${lowDiff.map(r => `<li>${esc(r.key)} — ${r.total}건, 평균 차별성 ${r.avgDiff}</li>`).join("")}</ul>` : '<p class="muted">해당 없음 (차별성 점수 입력 데이터 기준)</p>'}
        <h3>사진은 강하지만 운영성이 낮은 제품 (비주얼 ≥ 4, 운영성 ≤ 2)</h3>
        ${photoOnly.length ? `<ul style="margin-left:18px">${photoOnly.map(p =>
          `<li>${esc(p.name)}${p.isSample ? " <b>[샘플]</b>" : ""} — ${esc(p.storeName || "")} (비주얼 ${p.visualScore} / 운영성 ${p.opsScore})</li>`).join("")}</ul>` : '<p class="muted">해당 없음</p>'}
        <h3>운영상 비추천 구조</h3>
        ${opsBad.length ? `<ul style="margin-left:18px">${opsBad.map(r => `<li>${esc(r.key)} — 평균 운영성 ${r.avgOps}</li>`).join("")}</ul>` : '<p class="muted">해당 없음</p>'}
        <h3>시사이드브루 조건과 무관하게 제외하는 방향 (브랜드 기준)</h3>
        <ul style="margin-left:18px;font-size:12.5px">${BANNED_DIRECTIONS.map(b => `<li>${esc(b)}</li>`).join("")}</ul>
        ${this._limitBlock(products, "유행 의존도·모방 위험은 수치화되지 않으므로 조사자 메모와 함께 판단해야 합니다.")}
      </div>`;
  },

  /* 보고서 4: 시장 빈자리 */
  r4(products) {
    const results = saturationAnalysis(products);
    const candidatesArea = results.filter(r => ["개발 검토 가능", "제한적 사례", "데이터 부족"].includes(r.grade));
    return `
      <div class="report-section">
        <h2>보고서 4 — 시장 빈자리</h2>
        ${this._metaBlock(products)}
        <p class="muted">사례가 적은 구조를 나열하되, <b>사례가 적다 = 기회</b>로 단정하지 않습니다.
          낮은 수요·높은 생산 난도·낮은 보관성이 원인일 수 있으므로 대중성·운영성·판매 지속성 평가를 함께 표시합니다.</p>
        ${candidatesArea.length ? `<div class="table-wrap"><table class="data">
          <tr><th>제품 구조</th><th>전국 확인</th><th>부산 확인</th><th>해변 상권 확인</th>
              <th>대중성</th><th>평균 비주얼</th><th>평균 운영성</th><th>평균 차별성</th><th>신뢰도</th><th>개발 검토 의견</th></tr>
          ${candidatesArea.map(r => `<tr>
            <td><b>${esc(r.key)}</b></td>
            <td class="num">${r.total}</td><td class="num">${r.busan}</td><td class="num">${r.beach}</td>
            <td>${esc(r.popularity)}</td>
            <td class="num">${r.avgVisual ?? "미입력"}</td>
            <td class="num">${r.avgOps ?? "미입력"}</td>
            <td class="num">${r.avgDiff ?? "미입력"}</td>
            <td class="num">${r.reliability}%</td>
            <td>${r.grade === "개발 검토 가능"
              ? `${gradeBadge(r.grade)} 최근 판매 확인 ${r.recent}건 · 운영성 확인 후 후보 등록 검토`
              : r.grade === "데이터 부족"
                ? `${gradeBadge(r.grade)} 현재 수집 데이터 내 미확인 — 추가 조사 필요, 기회로 단정 금지`
                : `${gradeBadge(r.grade)} 사례 소수 — 수요·운영성 원인 검토 필요`}</td>
          </tr>`).join("")}
        </table></div>` : '<p class="muted">분석할 구조가 없습니다.</p>'}
        ${this._limitBlock(products, "빈자리 후보는 실제 개발 전 시사이드브루 후보 평가(100점 + 강제 탈락)를 거쳐야 합니다.")}
      </div>`;
  },

  /* 보고서 5: 개발 후보 */
  r5(candidates, products) {
    if (!candidates.length) return '<div class="empty-state">등록된 후보가 없습니다.</div>';
    const ranked = [...candidates].sort((a, b) => candidateTotal(b) - candidateTotal(a));
    return `
      <div class="report-section">
        <h2>보고서 5 — 시사이드브루 개발 후보</h2>
        ${this._metaBlock(products)}
        ${ranked.map(c => {
          const ko = candidateKnockedOut(c);
          return `
          <div class="card" style="${ko ? "border-color:var(--danger)" : ""}">
            <h3 style="margin-top:0">${esc(c.name)}${c.isSample ? " <b>[샘플]</b>" : ""} —
              총점 ${candidateTotal(c)}/100 ${ko ? '<span class="knockout-flag">강제 탈락</span>' : ""}
              <span class="badge gray">${esc(c.status || "아이디어")}</span></h3>
            <div class="grid-2" style="font-size:12.5px">
              <div>
                <b>콘셉트:</b> ${esc(c.concept || "-")}<br>
                <b>제품 구조:</b> ${esc([c.base, c.shape, c.structure].filter(Boolean).join(" × ") || "-")}<br>
                <b>구조적 차별점:</b> ${esc(c.differencePoint || "-")}<br>
                <b>버터솔트 적용법:</b> ${esc(c.butterSaltMethod || "-")}<br>
                <b>비주얼 표현(파도):</b> ${esc(c.waveExpression || "-")}<br>
                <b>참고 시장 사례:</b> ${esc(c.compareProducts || "-")}
              </div>
              <div>
                <b>생산 구조:</b> ${esc(c.productionTier || "미입력")}<br>
                <b>진열·포장:</b> ${esc([c.shelfStability, c.packaging].filter(Boolean).join(" · ") || "-")}<br>
                <b>제조 난도(공정):</b> ${esc(c.process || "-")}<br>
                <b>OEM 난도:</b> ${esc(c.oemDifficulty || "-")} · <b>시즌 확장:</b> ${esc(c.seasonPlan || "-")}<br>
                <b>예상 위험:</b> ${esc([c.imitationRisk, c.expectedIssues].filter(Boolean).join(" / ") || "-")}<br>
                <b>평가:</b> ${SCORE_WEIGHTS.map(w => `${w.label} ${(c.scores && c.scores[w.key] ? c.scores[w.key].score : 0)}/${w.max}`).join(" · ")}<br>
                <b>선정·탈락 의견:</b> ${ko ? `탈락 — ${c.knockouts.map(esc).join("; ")}${c.knockoutNote ? " (" + esc(c.knockoutNote) + ")" : ""}`
                  : c.status === "보류" ? "보류" : "평가 유지"}
              </div>
            </div>
          </div>`;
        }).join("")}
        ${this._limitBlock(products, "후보 평가 점수는 조사자 판단이며, 시제품 검증 전에는 가설입니다.")}
      </div>`;
  },

  /* 보고서 6: 최종 상위 3개 */
  r6(candidates) {
    if (!candidates.length) return '<div class="empty-state">등록된 후보가 없습니다.</div>';
    const ranked = [...candidates].sort((a, b) => candidateTotal(b) - candidateTotal(a));
    const eligible = ranked.filter(c => !candidateKnockedOut(c) && c.status !== "탈락" && c.status !== "보류");
    const top3 = eligible.slice(0, 3);
    const rest = ranked.filter(c => !top3.includes(c));
    return `
      <div class="report-section">
        <h2>보고서 6 — 최종 상위 3개 후보</h2>
        <div class="report-meta">생성일 ${today()} · 평가 기준: 100점(대중성30·비주얼25·차별성20·운영성15·브랜드10) + 강제 탈락 조건 · 탈락·보류 상태 제외</div>
        ${top3.length ? top3.map((c, i) => `
          <div class="card">
            <h3 style="margin-top:0">최종 ${i + 1}순위 — ${esc(c.name)}${c.isSample ? " <b>[샘플]</b>" : ""} (${candidateTotal(c)}/100)</h3>
            <div style="font-size:12.5px">
              <b>선정 이유:</b> ${SCORE_WEIGHTS.map(w => {
                const s = c.scores && c.scores[w.key];
                return s && s.note ? `${w.label}(${s.score}/${w.max}): ${esc(s.note)}` : null;
              }).filter(Boolean).join(" · ") || "세부 근거 미입력 — 후보 수정에서 항목별 근거를 기록하세요."}<br>
              <b>시장 근거(참고 사례):</b> ${esc(c.compareProducts || "미입력")}<br>
              <b>경쟁 제품과 차이:</b> ${esc(c.differencePoint || "미입력")}<br>
              <b>생산 구조:</b> ${esc(c.productionTier || "미입력")}<br>
              <b>시제품 제작 방향:</b> ${esc(c.process || "미입력")}${c.equipment ? ` · 장비: ${esc(c.equipment)}` : ""}<br>
              <b>검증해야 할 항목:</b> ${esc(c.expectedIssues || "미입력")}${c.shelfStability ? ` · 실온 진열: ${esc(c.shelfStability)}` : ""}
            </div>
          </div>`).join("") : '<p class="muted">강제 탈락·탈락·보류를 제외하면 남는 후보가 없습니다.</p>'}
        <h3>나머지 후보를 제외하는 이유</h3>
        ${rest.length ? `<ul style="margin-left:18px;font-size:12.5px">
          ${rest.map(c => `<li><b>${esc(c.name)}</b> (${candidateTotal(c)}/100) —
            ${candidateKnockedOut(c) ? `강제 탈락: ${c.knockouts.map(esc).join("; ")}`
              : c.status === "탈락" ? "수동 탈락 처리" : c.status === "보류" ? "보류 상태" : "총점 순위 미달"}</li>`).join("")}
        </ul>` : '<p class="muted">제외된 후보 없음</p>'}
        <div class="report-limits"><b>데이터 한계</b> — 순위는 등록된 평가 점수 기준 자동 산출이며,
          점수 근거가 비어 있으면 순위의 신뢰도도 낮습니다. 시제품 검증 전 확정하지 마십시오.</div>
      </div>`;
  },

  async downloadHtml() {
    const body = document.getElementById("report-body");
    if (!body) return;
    const css = await fetch("css/styles.css").then(r => r.text()).catch(() => "");
    const html = `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8">
<title>SEASIDE BREW 보고서 ${today()}</title><style>${css}
body{padding:30px;background:#fff} .link{text-decoration:none;color:inherit;cursor:default}</style></head>
<body><h1 style="color:#16233b">SEASIDE BREW 시장조사 보고서</h1>
<p style="color:#5b626b;font-size:12px">생성일 ${today()} · 이 파일은 생성 시점의 데이터 스냅샷입니다.</p>
${body.innerHTML}</body></html>`;
    downloadFile(`SEASIDEBREW_보고서_${this._current}_${today()}.html`, html, "text/html");
    toast("보고서 HTML 파일을 내려받았습니다. 브라우저에서 열어 인쇄·PDF 저장할 수 있습니다.");
  }
};
