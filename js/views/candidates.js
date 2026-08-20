window.Views = window.Views || {};

/* 시사이드브루 개발 후보 관리 · 평가 */
Views.candidates = {
  async render(el) {
    const candidates = await DB.getAll("candidates");
    const ranked = [...candidates].sort((a, b) => candidateTotal(b) - candidateTotal(a));
    const finalTop3 = ranked.filter(c => !candidateKnockedOut(c) && c.status !== "탈락" && c.status !== "보류").slice(0, 3);
    const top3Ids = new Set(finalTop3.map(c => c.id));

    el.innerHTML = `
      <div class="view-header">
        <div>
          <div class="view-title">시사이드브루 제품 후보</div>
          <div class="view-desc">100점 평가(${SCORE_WEIGHTS.map(w => `${w.label} ${w.max}`).join(" · ")}) + 강제 탈락 조건</div>
        </div>
        <div class="view-actions">
          <button class="btn brown" onclick="Views.candidates.openForm()">+ 후보 등록</button>
        </div>
      </div>

      <div class="card">
        <h3>브랜드 기준 요약</h3>
        <div class="muted" style="font-size:12px">
          맛 자산: 버터·솔트·버터솔트 (생크림 외에 구움 필링·스프레드·가나슈·글레이즈·부분 코팅·저수분 필링으로도 구현) ·
          제품 색상은 골든브라운·아이보리 중심, 네이비·블루는 패키지·띠지·픽·그래픽에 사용 ·
          파도는 파란 크림이 아니라 S자 곡선·단면 흐름·글레이즈 선 등 추상적 표현 ·
          갈매기는 빵 형태 금지(장식·픽·그래픽만).<br>
          <b style="color:var(--danger)">금지 방향:</b> ${BANNED_DIRECTIONS.map(esc).join(" · ")}
        </div>
      </div>

      ${!candidates.length ? `<div class="empty-state">
        등록된 후보가 없습니다.<br><br>
        <button class="btn brown" onclick="Views.data.loadCandidates()">📥 평가 완료된 후보 불러오기</button>
        <button class="btn secondary" onclick="Views.candidates.openForm()">직접 등록</button>
      </div>` : `
      <div class="table-wrap"><table class="data">
        <tr><th>순위</th><th>후보명</th><th>콘셉트</th><th>구조</th><th>생산 구조</th><th>개발 상태</th>
            <th>총점<br>/100</th><th>강제 탈락</th><th>최종 3후보</th><th></th></tr>
        ${ranked.map((c, i) => {
          const ko = candidateKnockedOut(c);
          return `<tr style="${ko ? "opacity:.75" : ""}">
          <td class="num">${i + 1}</td>
          <td><b><span class="link" onclick="Views.candidates.openDetail('${c.id}')">${esc(c.name)}</span></b>${sampleBadge(c)}</td>
          <td style="max-width:260px">${esc(c.concept || "-")}</td>
          <td class="small-note">${esc([c.base, c.shape, c.structure].filter(Boolean).join(" × ") || "-")}</td>
          <td class="small-note">${esc(c.productionTier || "-")}</td>
          <td><span class="badge ${c.status === "최종 후보" ? "ok" : c.status === "탈락" ? "danger" : "gray"}">${esc(c.status || "아이디어")}</span></td>
          <td class="num"><b>${candidateTotal(c)}</b></td>
          <td>${ko ? `<span class="knockout-flag">탈락 ${c.knockouts.length}건</span>` : "-"}</td>
          <td>${top3Ids.has(c.id) ? '<span class="badge ok">TOP 3</span>' : ko ? '<span class="badge danger">제외(강제탈락)</span>' : "-"}</td>
          <td style="white-space:nowrap">
            <button class="btn small secondary" onclick="Views.candidates.openForm('${c.id}')">수정</button>
            <button class="btn small danger" onclick="Views.candidates.remove('${c.id}')">삭제</button>
          </td></tr>`;
        }).join("")}
      </table></div>
      <div class="small-note mt8">최종 3후보는 강제 탈락 조건이 없고 상태가 탈락·보류가 아닌 후보 중 총점 상위 3개입니다.
        강제 탈락 조건이 하나라도 적용되면 점수와 무관하게 제외됩니다.</div>`}`;
  },

  async openForm(id) {
    const t = APP.taxonomy;
    const c = id ? await DB.get("candidates", id) : { scores: {}, knockouts: [] };
    const sc = (k) => (c.scores && c.scores[k]) || { score: "", note: "" };

    openModal(id ? `후보 수정 — ${c.name}` : "후보 등록", `
      <fieldset class="group"><legend>콘셉트</legend>
      <div class="form-grid">
        ${fText("cd-name", "후보 제품명", c.name || "", { req: true })}
        ${fSelect("cd-status", "개발 상태", t.candidateStatuses, c.status || "아이디어", { allowEmpty: false })}
        ${fArea("cd-concept", "콘셉트 한 문장", c.concept || "")}
        ${fText("cd-archetype", "기존 디저트 원형", c.archetype || "", { hint: "누구나 아는 익숙한 원형 기반이어야 함" })}
        ${fSelect("cd-base", "베이스", t.bases, c.base || "")}
        ${fSelect("cd-shape", "형태", t.shapes, c.shape || "")}
        ${fText("cd-structure", "제품 구조", c.structure || "")}
        ${fArea("cd-diffpoint", "기존 제품과 다른 점", c.differencePoint || "", { full: false })}
        ${fArea("cd-hook", "구조적 훅 (기억에 남는 지점)", c.structuralHook || "", { full: false })}
      </div></fieldset>

      <fieldset class="group"><legend>브랜드 결합</legend>
      <div class="form-grid">
        ${fSelect("cd-bs", "버터솔트 적용 방식", t.butterSaltMethods, c.butterSaltMethod || "")}
        ${fText("cd-wave", "파도 표현 방식", c.waveExpression || "", { hint: "S자 곡선·단면 흐름·글레이즈 선 등 추상 표현. 파란 크림·파도 모양 빵 금지" })}
        ${fText("cd-flavor", "예상 맛", c.expectedFlavor || "")}
        ${fText("cd-texture", "예상 식감", c.expectedTexture || "")}
        ${fText("cd-cross", "예상 단면", c.expectedCrossSection || "")}
      </div></fieldset>

      <fieldset class="group"><legend>운영·생산</legend>
      <div class="form-grid">
        ${fSelect("cd-tier", "생산 구조 (매뉴얼화 층)", t.productionTiers, c.productionTier || "", { hint: "매장에서 굽거나 조립할수록 다점포 편차가 커짐" })}
        ${fText("cd-shelf", "실온 진열 가능성", c.shelfStability || "", { hint: "검증 전이면 '추정' 명시" })}
        ${fArea("cd-process", "예상 제조 공정", c.process || "", { full: false })}
        ${fText("cd-equip", "필요한 장비", c.equipment || "")}
        ${fText("cd-pack", "포장 방식", c.packaging || "")}
        ${fSelect("cd-takeout", "테이크아웃 적합성", t.levels3, c.takeoutFit || "")}
        ${fSelect("cd-oem", "OEM 구현 난도", t.levels3, c.oemDifficulty || "")}
        ${fText("cd-season", "시즌 확장 방식", c.seasonPlan || "", { hint: "같은 베이스에서 맛만 교체 가능한지" })}
      </div></fieldset>

      <fieldset class="group"><legend>리스크</legend>
      <div class="form-grid">
        ${fText("cd-comparewith", "비교할 실제 제품 (제품 ID·이름)", c.compareProducts || "")}
        ${fArea("cd-imitation", "모방·유사성 위험", c.imitationRisk || "", { full: false })}
        ${fArea("cd-issues", "예상 문제점", c.expectedIssues || "", { full: false })}
        ${fArea("cd-improve", "개선안", c.improvements || "", { full: false })}
      </div></fieldset>

      <fieldset class="group"><legend>평가 (총점만 적지 말고 항목별 근거를 기록)</legend>
        ${SCORE_WEIGHTS.map(w => `
          <div class="form-grid mb8">
            ${fText(`cd-s-${w.key}`, `${w.label} (0~${w.max}점)`, sc(w.key).score, { type: "number" })}
            <div class="field" style="grid-column:span 2">
              <label>${w.label} 세부 근거</label>
              <input type="text" id="cd-n-${w.key}" value="${esc(sc(w.key).note)}">
            </div>
          </div>`).join("")}
      </fieldset>

      <fieldset class="group"><legend>강제 탈락 조건 (하나라도 체크되면 점수와 무관하게 최종 3후보 제외)</legend>
        ${KNOCKOUT_CONDITIONS.map((k, i) => `
          <label style="display:block;font-size:12.5px;margin-bottom:4px;cursor:pointer">
            <input type="checkbox" class="cd-ko" value="${esc(k)}" ${c.knockouts && c.knockouts.includes(k) ? "checked" : ""}> ${esc(k)}
          </label>`).join("")}
        ${fArea("cd-konote", "탈락 사유 상세", c.knockoutNote || "")}
      </fieldset>`, `
      <button class="btn secondary" onclick="closeModal()">취소</button>
      <button class="btn brown" onclick="Views.candidates.save('${id || ""}')">저장</button>`);
  },

  async save(id) {
    const name = gv("cd-name");
    if (!name) { toast("후보 제품명은 필수입니다.", true); return; }

    // 금지 방향 키워드 경고
    const textAll = [name, gv("cd-concept"), gv("cd-structure"), gv("cd-wave")].join(" ");
    const bannedHit = BANNED_DIRECTIONS.filter(b => {
      const kw = b.replace(/\+.*$/, "").split(" ")[0];
      return kw.length >= 2 && textAll.includes(kw.slice(0, Math.min(4, kw.length)));
    });

    const scores = {};
    let scoreErr = null;
    SCORE_WEIGHTS.forEach(w => {
      const v = gvNum(`cd-s-${w.key}`);
      if (v !== null && (v < 0 || v > w.max)) scoreErr = `${w.label} 점수는 0~${w.max} 사이여야 합니다.`;
      scores[w.key] = { score: v ?? 0, note: gv(`cd-n-${w.key}`) };
    });
    if (scoreErr) { toast(scoreErr, true); return; }

    const knockouts = Array.from(document.querySelectorAll(".cd-ko:checked")).map(el => el.value);
    const existing = id ? await DB.get("candidates", id) : null;
    const rec = {
      ...(existing || {}),
      id: id || await DB.nextId("candidate"),
      name, status: gv("cd-status"), concept: gv("cd-concept"), archetype: gv("cd-archetype"),
      base: gv("cd-base"), shape: gv("cd-shape"), structure: gv("cd-structure"),
      differencePoint: gv("cd-diffpoint"), structuralHook: gv("cd-hook"),
      butterSaltMethod: gv("cd-bs"), waveExpression: gv("cd-wave"),
      expectedFlavor: gv("cd-flavor"), expectedTexture: gv("cd-texture"), expectedCrossSection: gv("cd-cross"),
      productionTier: gv("cd-tier"),
      shelfStability: gv("cd-shelf"), process: gv("cd-process"), equipment: gv("cd-equip"),
      packaging: gv("cd-pack"), takeoutFit: gv("cd-takeout"), oemDifficulty: gv("cd-oem"),
      seasonPlan: gv("cd-season"), compareProducts: gv("cd-comparewith"),
      imitationRisk: gv("cd-imitation"), expectedIssues: gv("cd-issues"), improvements: gv("cd-improve"),
      scores, knockouts, knockoutNote: gv("cd-konote"),
      createdAt: existing ? existing.createdAt : nowIso(), updatedAt: nowIso()
    };
    await DB.put("candidates", rec);
    closeModal();
    toast(`후보 저장 완료 — 총점 ${candidateTotal(rec)}점${knockouts.length ? " · 강제 탈락 " + knockouts.length + "건 적용" : ""}`);
    if (bannedHit.length) toast("주의: 금지 방향 키워드와 겹칠 수 있습니다 — " + bannedHit.join(", "), true);
    goto("candidates");
  },

  async openDetail(id) {
    const c = await DB.get("candidates", id);
    if (!c) return;
    const ko = candidateKnockedOut(c);
    const total = candidateTotal(c);

    // 비교 제품 조회
    const compareIds = (c.compareProducts || "").split(/[,\s]+/).filter(x => /^P-/.test(x));
    const compared = [];
    for (const pid of compareIds) {
      const p = await DB.get("products", pid);
      if (p) compared.push(p);
    }

    const row = (label, val) =>
      `<tr><th style="width:150px;background:#f4efe3;color:var(--ink);position:static">${esc(label)}</th><td>${esc(val || "-")}</td></tr>`;

    openModal(`후보 상세 — ${c.name}`, `
      <div class="score-row">
        <div class="score-total">${total}<span style="font-size:14px;color:var(--ink-2)">/100</span></div>
        <div>
          ${SCORE_WEIGHTS.map(w => {
            const s = c.scores && c.scores[w.key] ? c.scores[w.key] : { score: 0, note: "" };
            return `<div style="font-size:12px"><b>${w.label}</b> ${s.score}/${w.max}${s.note ? ` — <span class="muted">${esc(s.note)}</span>` : ""}</div>`;
          }).join("")}
        </div>
      </div>
      ${ko ? `<div class="card" style="border-color:var(--danger);background:#fdf3f1">
        <b class="knockout-flag">강제 탈락 적용 — 점수와 무관하게 최종 3후보에서 제외됩니다.</b>
        <ul style="margin:6px 0 0 18px;font-size:12.5px">${c.knockouts.map(k => `<li>${esc(k)}</li>`).join("")}</ul>
        ${c.knockoutNote ? `<div class="small-note mt8">상세: ${esc(c.knockoutNote)}</div>` : ""}</div>` : ""}
      <div class="grid-2">
        <table class="data" style="font-size:12px">
          ${row("개발 상태", c.status)}
          ${row("콘셉트", c.concept)}
          ${row("기존 디저트 원형", c.archetype)}
          ${row("구조", [c.base, c.shape, c.structure].filter(Boolean).join(" × "))}
          ${row("기존 제품과 다른 점", c.differencePoint)}
          ${row("구조적 훅", c.structuralHook)}
          ${row("버터솔트 적용", c.butterSaltMethod)}
          ${row("파도 표현", c.waveExpression)}
          ${row("예상 맛·식감", [c.expectedFlavor, c.expectedTexture].filter(Boolean).join(" · "))}
          ${row("예상 단면", c.expectedCrossSection)}
        </table>
        <table class="data" style="font-size:12px">
          ${row("생산 구조", c.productionTier)}
          ${row("실온 진열 가능성", c.shelfStability)}
          ${row("예상 제조 공정", c.process)}
          ${row("필요 장비", c.equipment)}
          ${row("포장 · 테이크아웃", [c.packaging, c.takeoutFit && "테이크아웃 " + c.takeoutFit].filter(Boolean).join(" · "))}
          ${row("OEM 난도", c.oemDifficulty)}
          ${row("시즌 확장", c.seasonPlan)}
          ${row("모방·유사성 위험", c.imitationRisk)}
          ${row("예상 문제점", c.expectedIssues)}
          ${row("개선안", c.improvements)}
        </table>
      </div>
      ${compared.length ? `<h4 style="color:var(--brown);margin:12px 0 6px">참고 시장 사례</h4>
        <div class="table-wrap"><table class="data">
          <tr><th>제품</th><th>매장</th><th>구조</th><th>가격</th><th>신뢰도</th></tr>
          ${compared.map(p => `<tr>
            <td><span class="link" onclick="Views.products.openDetail('${p.id}')">${esc(p.name)}</span>${sampleBadge(p)}</td>
            <td>${esc(p.storeName || "-")}</td><td>${esc(structureKey(p))}</td>
            <td class="num">${fmtPrice(p.price)}</td><td>${verifyBadge(p.verifyStatus)}</td></tr>`).join("")}
        </table></div>` : ""}`, `
      <button class="btn secondary" onclick="closeModal()">닫기</button>
      <button class="btn brown" onclick="Views.candidates.openForm('${c.id}')">수정</button>`);
  },

  async remove(id) {
    if (!(await confirmDialog("이 후보를 삭제할까요?"))) return;
    await DB.del("candidates", id);
    toast("삭제되었습니다.");
    goto("candidates");
  }
};
