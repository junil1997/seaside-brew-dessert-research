window.Views = window.Views || {};

/* 분류값 관리 */
Views.taxonomy = {
  LABELS: {
    regions: "지역", tradeAreas: "상권 유형", storeTypes: "매장 유형",
    bases: "베이스", shapes: "형태", structures: "제조 구조",
    fillingMethods: "필링 방식", surfaces: "표면 처리", flavors: "맛",
    textures: "식감", colors: "색상", displayTypes: "진열 방식",
    storageConds: "보관 조건", packagings: "포장 방식",
    sourceTypes: "출처 유형", imageTypes: "이미지 유형", eatingMethods: "먹는 방식",
    butterSaltMethods: "버터솔트 적용 방식", candidateStatuses: "후보 개발 상태"
  },

  async render(el) {
    const t = APP.taxonomy;
    el.innerHTML = `
      <div class="view-header">
        <div>
          <div class="view-title">분류값 관리</div>
          <div class="view-desc">제품 분해 공식(베이스 × 형태 × 제조 구조 × 필링 × 표면 × 식감 × 먹는 방식)에 쓰이는 분류값을 직접 추가·삭제할 수 있습니다</div>
        </div>
        <div class="view-actions">
          <button class="btn danger" onclick="Views.taxonomy.resetAll()">기본값으로 초기화</button>
        </div>
      </div>
      <div class="card small-note">
        값을 삭제해도 이미 그 값으로 저장된 제품 데이터는 바뀌지 않습니다(필터에는 계속 나타날 수 있음).
        시스템 고정 목록(판매 상태·확인 상태·점수 단계)은 수정할 수 없습니다.
      </div>
      ${Object.keys(this.LABELS).map(key => `
        <div class="card">
          <h3>${this.LABELS[key]} <span class="small-note">(${(t[key] || []).length}개)</span></h3>
          <div class="tag-list mb8">
            ${(t[key] || []).map((v, i) => `
              <span class="tag-item">${esc(v)}
                <button title="삭제" onclick="Views.taxonomy.removeValue('${key}', ${i})">×</button></span>`).join("")}
          </div>
          <div style="display:flex;gap:8px">
            <input type="text" id="tx-add-${key}" placeholder="새 값 입력" style="padding:6px 9px;border:1px solid #cfc8b8;border-radius:5px;font-size:12.5px;width:220px">
            <button class="btn small" onclick="Views.taxonomy.addValue('${key}')">추가</button>
          </div>
        </div>`).join("")}`;
    Object.keys(this.LABELS).forEach(key => {
      const input = document.getElementById(`tx-add-${key}`);
      if (input) input.addEventListener("keydown", e => { if (e.key === "Enter") this.addValue(key); });
    });
  },

  async addValue(key) {
    const input = document.getElementById(`tx-add-${key}`);
    const v = input.value.trim();
    if (!v) return;
    const t = await DB.getTaxonomy();
    if (t[key].includes(v)) { toast("이미 있는 값입니다.", true); return; }
    t[key].push(v);
    await DB.saveTaxonomy(t);
    APP.taxonomy = t;
    toast(`'${v}' 추가됨`);
    this.render(document.getElementById("view"));
  },

  async removeValue(key, idx) {
    const t = await DB.getTaxonomy();
    const v = t[key][idx];
    if (!(await confirmDialog(`'${v}' 값을 목록에서 삭제할까요? 기존 데이터는 유지됩니다.`))) return;
    t[key].splice(idx, 1);
    await DB.saveTaxonomy(t);
    APP.taxonomy = t;
    this.render(document.getElementById("view"));
  },

  async resetAll() {
    if (!(await confirmDialog("모든 분류값을 기본값으로 초기화할까요? 직접 추가한 값은 사라집니다."))) return;
    await DB.saveTaxonomy({});
    APP.taxonomy = await DB.getTaxonomy();
    toast("기본값으로 초기화되었습니다.");
    this.render(document.getElementById("view"));
  }
};
