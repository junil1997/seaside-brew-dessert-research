/* 유사제품 비교 · 포화도 분석 로직 */

/* 두 제품의 유사도(0~100)와 근거 목록 */
function similarityScore(a, b) {
  let score = 0;
  const reasons = [];
  const diffs = [];

  if (a.base && a.base === b.base) { score += 25; reasons.push("같은 베이스"); }
  else diffs.push(`베이스: ${a.base || "-"} ↔ ${b.base || "-"}`);

  if (a.structure && a.structure === b.structure) { score += 20; reasons.push("같은 제조 구조"); }
  else diffs.push(`제조 구조: ${a.structure || "-"} ↔ ${b.structure || "-"}`);

  if (a.fillingMethod && a.fillingMethod === b.fillingMethod) { score += 15; reasons.push("같은 필링 방식"); }
  else diffs.push(`필링: ${a.fillingMethod || "-"} ↔ ${b.fillingMethod || "-"}`);

  if (a.shape && a.shape === b.shape) { score += 10; reasons.push("비슷한 형태"); }
  else diffs.push(`형태: ${a.shape || "-"} ↔ ${b.shape || "-"}`);

  // 맛: 주맛 일치 10, 주↔보조 교차 일치 5
  if (a.mainFlavor && a.mainFlavor === b.mainFlavor) { score += 10; reasons.push("같은 주요 맛"); }
  else if (a.mainFlavor && (a.mainFlavor === b.subFlavor || a.subFlavor === b.mainFlavor)) { score += 5; reasons.push("맛 조합 일부 겹침"); }
  else diffs.push(`맛: ${a.mainFlavor || "-"} ↔ ${b.mainFlavor || "-"}`);

  if (a.surfaceFinish && a.surfaceFinish === b.surfaceFinish) { score += 5; reasons.push("같은 표면 처리"); }
  if (a.tradeArea && a.tradeArea === b.tradeArea) { score += 5; reasons.push("같은 상권"); }

  const pa = Number(a.price), pb = Number(b.price);
  if (pa && pb && Math.abs(pa - pb) <= Math.max(pa, pb) * 0.2) { score += 5; reasons.push("비슷한 가격대(±20%)"); }

  // 진열 방식 동일 시 소폭 가산
  if (a.displayType && a.displayType === b.displayType) { score += 5; reasons.push("같은 진열 방식"); }

  return { score: Math.min(100, score), reasons, diffs };
}

/* 제품 구조 시그니처: 베이스 × 형태 × 제조 구조 × 필링 방식 */
function structureKey(p) {
  return [p.base || "미입력", p.shape || "미입력", p.structure || "미입력", p.fillingMethod || "미입력"].join(" × ");
}

/* 포화도 분석: 구조 시그니처별 집계 및 등급 판정 */
function saturationAnalysis(products) {
  const groups = {};
  products.forEach(p => {
    const key = structureKey(p);
    if (!groups[key]) groups[key] = { key, items: [] };
    groups[key].items.push(p);
  });

  const results = Object.values(groups).map(g => {
    const items = g.items;
    const total = items.length;
    const regionCounts = countBy(items, p => p.region);
    const busan = items.filter(p => p.region === "부산").length;
    const beach = items.filter(p => p.tradeArea === "해변 관광상권").length;
    const recent = items.filter(p => p.onSale === "판매중" && monthsAgo(p.saleCheckedDate, 6)).length;

    // 데이터 신뢰도: 공식/복수 출처 비율
    const trusted = items.filter(p => ["공식 확인", "복수 출처 확인"].includes(p.verifyStatus)).length;
    const reliability = total ? Math.round(trusted / total * 100) : 0;

    // 평균 점수(1~5, 입력된 것만)
    const avg = (key) => {
      const vals = items.map(p => Number(p[key])).filter(v => v >= 1);
      return vals.length ? +(vals.reduce((s, v) => s + v, 0) / vals.length).toFixed(1) : null;
    };
    const avgVisual = avg("visualScore"), avgDiff = avg("diffScore"), avgOps = avg("opsScore");

    // 대중성 근사: 확인 건수 + 최근 판매 비중
    const popularity = total >= 8 ? "높음" : total >= 3 ? "중간" : "낮음(표본 기준)";

    // 등급 판정
    let grade;
    if (total >= 15) grade = "과포화";
    else if (total >= 8) grade = "경쟁 높음";
    else if (total >= 4) grade = "일반적";
    else if (total <= 1) grade = "데이터 부족";
    else {
      // 2~3건: 운영성·판매 지속성으로 구분
      if (avgOps !== null && avgOps <= 2) grade = "운영상 비추천";
      else if (recent > 0 && (avgOps === null || avgOps >= 3)) grade = "개발 검토 가능";
      else grade = "제한적 사례";
    }
    // 운영성 매우 낮으면 규모 무관 비추천 병기
    const opsWarning = (avgOps !== null && avgOps <= 2);

    return {
      key: g.key, items, total, regionCounts, busan, beach, recent,
      reliability, avgVisual, avgDiff, avgOps, popularity, grade, opsWarning
    };
  });

  return results.sort((a, b) => b.total - a.total);
}

const GRADE_BADGE = {
  "과포화": "danger", "경쟁 높음": "warn", "일반적": "gray",
  "제한적 사례": "brown", "개발 검토 가능": "ok", "데이터 부족": "gray", "운영상 비추천": "danger"
};
function gradeBadge(grade) {
  return `<span class="badge ${GRADE_BADGE[grade] || "gray"}">${esc(grade)}</span>`;
}

/* 후보 총점 계산 */
function candidateTotal(c) {
  let sum = 0;
  SCORE_WEIGHTS.forEach(w => {
    const s = c.scores && c.scores[w.key] ? Number(c.scores[w.key].score) || 0 : 0;
    sum += Math.min(s, w.max);
  });
  return sum;
}
function candidateKnockedOut(c) {
  return Array.isArray(c.knockouts) && c.knockouts.length > 0;
}
