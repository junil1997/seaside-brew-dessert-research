window.Views = window.Views || {};

/* 데이터 가져오기 · 내보내기 · 중복 관리 · 샘플 데이터 */
Views.data = {
  STORE_HEADERS: ["매장명", "브랜드명", "지점명", "주소", "지역", "상권 유형", "매장 유형",
    "공식 홈페이지", "공식 SNS", "지도 URL", "조사일", "마지막 확인일", "비고"],
  PRODUCT_HEADERS: ["제품명", "매장명", "지점명", "지역", "상권 유형", "현재 판매 여부", "판매 확인일", "가격",
    "베이스", "형태", "제조 구조", "필링 방식", "표면 처리", "식감", "먹는 방식", "주요 맛", "보조 맛", "색상",
    "진열 방식", "예상 보관 조건", "포장 방식", "테이크아웃 적합성", "시즌 제품", "지역 한정",
    "맛 확장 가능성", "OEM 가능성", "제조 난도", "비주얼 점수", "차별성 점수", "운영성 점수",
    "제품 설명", "비주얼 특징", "구조적 차별점", "예상 문제점", "조사자 메모",
    "정보 확인 상태", "출처 유형", "출처 URL", "출처 확인일", "대표 이미지 URL", "이미지 게시물 URL"],

  async render(el) {
    const products = await DB.getAll("products");
    const sampleCnt = products.filter(p => p.isSample).length;
    el.innerHTML = `
      <div class="view-header">
        <div>
          <div class="view-title">데이터 가져오기 · 내보내기</div>
          <div class="view-desc">CSV·엑셀 일괄 업로드, 백업, 중복 관리, 샘플 데이터</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card" style="border-color:var(--brown);background:#fffdf6">
          <h3>0) 수집한 전국 조사 데이터 불러오기</h3>
          <p class="muted mb8">조사·수집이 끝난 전국 데이터(<code>수집데이터_전체.csv</code>)를 이 브라우저로 불러옵니다.
            데이터는 브라우저마다 따로 저장되므로, 다른 PC·다른 브라우저에서 처음 열었다면 이 버튼을 누르세요.
            이미 있는 제품은 중복 등록되니 빈 상태에서 실행하는 것을 권장합니다.</p>
          <button class="btn brown" onclick="Views.data.loadCollected()">📥 전국 조사 데이터 불러오기</button>
          <button class="btn brown" onclick="Views.data.loadCandidates()">📥 시사이드브루 후보 불러오기</button>
          <button class="btn secondary" onclick="Views.data.saveSnapshot()">💾 현재 데이터를 프로젝트 폴더에 저장</button>
          <div class="small-note mt8">저장하면 <code>조사데이터_스냅샷.json</code>으로 보관되어, 다른 PC·브라우저에서 [불러오기]로 이미지까지 그대로 복원됩니다.</div>
        </div>

        <div class="card">
          <h3>1) 업로드 양식 내려받기</h3>
          <p class="muted mb8">양식의 1행(머리글)은 수정하지 마세요. 2행의 예시(샘플 표기)는 지우고 실제 데이터를 입력합니다.
            엑셀에서 저장 시 "CSV UTF-8" 형식을 권장합니다.</p>
          <button class="btn secondary" onclick="Views.data.downloadTemplate('store')">매장 업로드 양식 (CSV)</button>
          <button class="btn secondary" onclick="Views.data.downloadTemplate('product')">제품 업로드 양식 (CSV)</button>
        </div>

        <div class="card">
          <h3>2) CSV · 엑셀 일괄 업로드</h3>
          <div class="form-grid">
            <div class="field"><label>데이터 종류</label>
              <select id="io-kind"><option value="store">매장</option><option value="product">제품</option></select></div>
            <div class="field"><label>파일 선택 (.csv / .xlsx)</label>
              <input type="file" id="io-file" accept=".csv,.xlsx,.xls"></div>
          </div>
          <button class="btn brown mt8" onclick="Views.data.importFile()">업로드 실행</button>
          <div class="small-note mt8">엑셀(.xlsx)은 인터넷 연결 시 변환 모듈(SheetJS)을 자동으로 불러옵니다.
            오프라인이면 엑셀에서 CSV로 저장한 뒤 업로드하세요.</div>
          <div id="io-result" class="mt8"></div>
        </div>

        <div class="card">
          <h3>3) 전체 백업 · 복원 (JSON)</h3>
          <p class="muted mb8">이미지 포함 전체 데이터를 파일 하나로 백업합니다. 정기적으로 백업해 두세요.</p>
          <button class="btn" onclick="Views.data.backup()">전체 백업 내려받기</button>
          <div class="form-grid mt8">
            <div class="field"><label>백업 파일 복원</label><input type="file" id="io-restore" accept=".json"></div>
            <div class="field"><label style="display:flex;gap:6px;align-items:center;margin-top:18px;cursor:pointer">
              <input type="checkbox" id="io-replace"> 기존 데이터를 지우고 복원(전체 교체)</label></div>
          </div>
          <button class="btn danger mt8" onclick="Views.data.restore()">복원 실행</button>
        </div>

        <div class="card">
          <h3>4) 데이터 내보내기</h3>
          <button class="btn secondary" onclick="Views.products.exportCsv()">제품 전체 CSV</button>
          <button class="btn secondary" onclick="Views.data.exportStores()">매장 전체 CSV</button>
          <button class="btn secondary" onclick="Views.data.exportCandidates()">후보 전체 CSV</button>
        </div>

        <div class="card">
          <h3>5) 중복 후보 확인 · 병합</h3>
          <p class="muted mb8">같은 매장에 이름이 같은(공백 무시) 제품을 찾아 병합합니다.</p>
          <button class="btn" onclick="Views.data.findDuplicates()">중복 검사 실행</button>
          <div id="io-dup" class="mt8"></div>
        </div>

        <div class="card" style="border-color:#d9b944">
          <h3>6) 개발 검증용 샘플 데이터</h3>
          <p class="muted mb8">가상의 매장 5곳·제품 6종·후보 2건이 <b>[샘플]</b> 표기와 함께 등록됩니다.
            실제 매장·제품이 아니며 시장 판단에 사용하면 안 됩니다.</p>
          <button class="btn secondary" onclick="Views.data.seedSample()">샘플 데이터 넣기</button>
          <button class="btn danger" onclick="Views.data.clearSample()">샘플 데이터 전체 삭제${sampleCnt ? ` (${sampleCnt}건)` : ""}</button>
        </div>

        <div class="card" style="border-color:var(--danger)">
          <h3>7) 전체 데이터 삭제</h3>
          <button class="btn danger" onclick="Views.data.wipeAll()">모든 데이터 삭제 (되돌릴 수 없음)</button>
        </div>
      </div>

      <div class="card small-note">
        자동 수집 기능은 1차 버전에 포함되지 않았습니다. 추후 구현 시 원칙:
        공개 정보만 사용 · 사이트 약관과 접근 제한 준수 · 로그인/차단 우회 금지 · 개인정보 수집 금지 ·
        원문과 이미지 출처 보존 · 수집일 기록 · 판매 여부를 임의로 확정하지 않고 미확인 처리.
      </div>`;
  },

  /* ---------- 양식 ---------- */
  downloadTemplate(kind) {
    if (kind === "store") {
      const rows = [this.STORE_HEADERS, [
        "(샘플) 예시베이커리 — 실제 매장 아님", "예시브랜드", "본점", "부산 수영구 예시로 1", "부산", "해변 관광상권",
        "베이커리 전문점", "https://example.com", "https://instagram.com/example", "", today(), today(), "예시 행 — 삭제 후 사용"
      ]];
      downloadFile("매장_업로드양식.csv", csvStringify(rows), "text/csv");
    } else {
      const example = ["(샘플) 예시 버터솔트 바 — 실제 제품 아님", "(샘플) 예시베이커리 — 실제 매장 아님", "본점", "부산", "해변 관광상권",
        "판매중", today(), "4800", "브리오슈", "바", "구움 필링", "굽기 전 삽입", "브러싱", "겉바속촉", "한 손",
        "버터솔트", "꿀", "골든브라운", "실온 진열", "실온 가능(추정)", "개별 비닐 포장", "상", "", "",
        "상", "중", "중", "4", "3", "4", "예시 행 — 삭제 후 사용", "", "", "", "",
        "사진·설명 기반 추정", "블로그", "https://example.com/post", today(), "", ""];
      downloadFile("제품_업로드양식.csv", csvStringify([this.PRODUCT_HEADERS, example]), "text/csv");
    }
    toast("양식을 내려받았습니다.");
  },

  /* ---------- 파일 읽기 (CSV/XLSX) ---------- */
  async _readRows(file) {
    if (/\.xlsx?$/i.test(file.name)) {
      if (!window.XLSX) {
        toast("엑셀 변환 모듈을 불러오는 중…");
        await new Promise((res, rej) => {
          const s = document.createElement("script");
          s.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
          s.onload = res;
          s.onerror = () => rej(new Error("엑셀 모듈을 불러올 수 없습니다(오프라인?). 엑셀에서 CSV로 저장 후 업로드하세요."));
          document.head.appendChild(s);
        });
      }
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      return XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: "" });
    }
    const text = await file.text();
    return csvParse(text);
  },

  async importFile() {
    const kind = gv("io-kind");
    const fileEl = document.getElementById("io-file");
    const file = fileEl.files[0];
    const out = document.getElementById("io-result");
    if (!file) { toast("파일을 선택하세요.", true); return; }
    let rows;
    try { rows = await this._readRows(file); }
    catch (e) { toast(e.message, true); return; }
    if (!rows || rows.length < 2) { toast("데이터 행이 없습니다.", true); return; }
    const { added, skipped, errors } = await this.importRows(kind, rows);
    if (out) out.innerHTML = `<div class="badge ok">완료</div> 추가 ${added}건 · 중복 건너뜀 ${skipped}건 · 오류 ${errors.length}건
      ${errors.length ? `<div class="small-note mt8" style="color:var(--danger)">${errors.slice(0, 10).map(esc).join("<br>")}${errors.length > 10 ? "<br>…" : ""}</div>` : ""}`;
    toast(`업로드 완료: ${added}건 추가`);
    refreshDataStatus();
  },

  /* CSV/엑셀 행 배열을 실제 레코드로 등록 (importFile과 seed 주입이 공용) */
  async importRows(kind, rows) {
    const headers = rows[0].map(h => String(h).trim());
    const dataRows = rows.slice(1).filter(r => r.some(c => String(c).trim() !== ""));
    const col = (name) => headers.indexOf(name);
    const val = (r, name) => { const i = col(name); return i >= 0 ? String(r[i] ?? "").trim() : ""; };

    const errors = [];
    let added = 0, skipped = 0;

    if (kind === "store") {
      if (col("매장명") < 0) { toast("머리글에 '매장명'이 없습니다. 양식을 확인하세요.", true); return { added, skipped, errors }; }
      const existing = await DB.getAll("stores");
      for (let i = 0; i < dataRows.length; i++) {
        const r = dataRows[i];
        const name = val(r, "매장명");
        if (!name) { errors.push(`${i + 2}행: 매장명 누락`); continue; }
        const branch = val(r, "지점명");
        if (existing.find(s => s.name.replace(/\s/g, "") === name.replace(/\s/g, "") && (s.branchName || "") === branch)) {
          skipped++; continue;
        }
        const rec = {
          id: await DB.nextId("store"), name, brand: val(r, "브랜드명"), branchName: branch,
          address: val(r, "주소"), region: val(r, "지역"), tradeArea: val(r, "상권 유형"),
          storeType: val(r, "매장 유형"), website: val(r, "공식 홈페이지"), sns: val(r, "공식 SNS"),
          mapUrl: val(r, "지도 URL"), surveyDate: val(r, "조사일") || today(),
          lastChecked: val(r, "마지막 확인일") || today(), notes: val(r, "비고"),
          isSample: name.includes("샘플"), createdAt: nowIso(), updatedAt: nowIso()
        };
        await DB.put("stores", rec);
        existing.push(rec);
        added++;
      }
    } else {
      if (col("제품명") < 0 || col("매장명") < 0) { toast("머리글에 '제품명'/'매장명'이 없습니다. 양식을 확인하세요.", true); return { added, skipped, errors }; }
      const stores = await DB.getAll("stores");
      for (let i = 0; i < dataRows.length; i++) {
        const r = dataRows[i];
        const name = val(r, "제품명");
        const storeName = val(r, "매장명");
        if (!name || !storeName) { errors.push(`${i + 2}행: 제품명 또는 매장명 누락`); continue; }
        const branch = val(r, "지점명");
        let store = stores.find(s => s.name.replace(/\s/g, "") === storeName.replace(/\s/g, "") && (!branch || (s.branchName || "") === branch));
        if (!store) {
          store = {
            id: await DB.nextId("store"), name: storeName, branchName: branch,
            region: val(r, "지역"), tradeArea: val(r, "상권 유형"),
            surveyDate: today(), lastChecked: today(),
            notes: "제품 CSV 업로드 시 자동 생성", isSample: storeName.includes("샘플"),
            createdAt: nowIso(), updatedAt: nowIso()
          };
          await DB.put("stores", store);
          stores.push(store);
        }
        const num = (n) => { const v = val(r, n); return v === "" ? null : Number(v.replace(/[,원]/g, "")); };
        const rec = {
          id: await DB.nextId("product"), name,
          storeId: store.id, storeName: store.name, branchName: store.branchName || "",
          region: val(r, "지역") || store.region || "", tradeArea: val(r, "상권 유형") || store.tradeArea || "",
          onSale: val(r, "현재 판매 여부") || "미확인", saleCheckedDate: val(r, "판매 확인일"),
          price: num("가격"), base: val(r, "베이스"), shape: val(r, "형태"), structure: val(r, "제조 구조"),
          fillingMethod: val(r, "필링 방식"), surfaceFinish: val(r, "표면 처리"), texture: val(r, "식감"),
          eatingMethod: val(r, "먹는 방식"), mainFlavor: val(r, "주요 맛"), subFlavor: val(r, "보조 맛"),
          color: val(r, "색상"), displayType: val(r, "진열 방식"), storageCond: val(r, "예상 보관 조건"),
          packaging: val(r, "포장 방식"), takeoutFit: val(r, "테이크아웃 적합성"),
          isSeasonal: /^y|예|시즌/i.test(val(r, "시즌 제품")), isRegionLimited: /^y|예|한정/i.test(val(r, "지역 한정")),
          flavorExt: val(r, "맛 확장 가능성"), oemFeasibility: val(r, "OEM 가능성"), difficulty: val(r, "제조 난도"),
          visualScore: num("비주얼 점수"), diffScore: num("차별성 점수"), opsScore: num("운영성 점수"),
          description: val(r, "제품 설명"), visualFeature: val(r, "비주얼 특징"),
          structuralDiff: val(r, "구조적 차별점"), expectedIssues: val(r, "예상 문제점"), memo: val(r, "조사자 메모"),
          verifyStatus: val(r, "정보 확인 상태") || "미확인", sourceType: val(r, "출처 유형"),
          sourceUrl: val(r, "출처 URL"), sourceCheckedDate: val(r, "출처 확인일"),
          isSample: name.includes("샘플"), createdAt: nowIso(), updatedAt: nowIso()
        };
        await DB.put("products", rec);
        const imgUrl = val(r, "대표 이미지 URL");
        if (imgUrl) {
          await DB.put("images", {
            id: await DB.nextId("image"), productId: rec.id, type: "대표 외관",
            imageUrl: imgUrl, postUrl: val(r, "이미지 게시물 URL"), author: "",
            checkedDate: val(r, "출처 확인일") || today(), desc: "CSV 업로드로 등록",
            rightsNote: "", uploaded: false, dataUrl: null, isSample: rec.isSample, createdAt: nowIso()
          });
        }
        added++;
      }
    }
    return { added, skipped, errors };
  },

  /* ---------- 백업/복원 ---------- */
  async backup() {
    const data = await DB.exportAll();
    downloadFile(`SEASIDEBREW_백업_${today()}.json`, JSON.stringify(data), "application/json");
    toast("백업 파일을 내려받았습니다.");
  },
  async restore() {
    const fileEl = document.getElementById("io-restore");
    const file = fileEl.files[0];
    if (!file) { toast("백업 파일을 선택하세요.", true); return; }
    const replace = gvChk("io-replace");
    if (!(await confirmDialog(replace ? "기존 데이터를 모두 지우고 백업으로 교체합니다. 계속할까요?" : "백업 데이터를 현재 데이터에 추가(병합)합니다. 계속할까요?"))) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data.products && !data.stores) throw new Error("올바른 백업 파일이 아닙니다.");
      await DB.importAll(data, { replace });
      toast("복원이 완료되었습니다.");
      goto("dashboard");
    } catch (e) { toast("복원 실패: " + e.message, true); }
  },

  /* ---------- 내보내기 ---------- */
  async exportStores() {
    const stores = await DB.getAll("stores");
    const rows = [["매장ID", ...this.STORE_HEADERS, "샘플 여부"]].concat(stores.map(s => [
      s.id, s.name, s.brand, s.branchName, s.address, s.region, s.tradeArea, s.storeType,
      s.website, s.sns, s.mapUrl, s.surveyDate, s.lastChecked, s.notes, s.isSample ? "샘플" : ""
    ]));
    downloadFile(`매장목록_${today()}.csv`, csvStringify(rows), "text/csv");
  },
  async exportCandidates() {
    const cs = await DB.getAll("candidates");
    const headers = ["후보ID", "후보명", "개발 상태", "콘셉트", "원형", "베이스", "형태", "구조", "다른 점", "구조적 훅",
      "버터솔트 적용", "파도 표현", "예상 맛", "예상 식감", "예상 단면", "실온 진열", "제조 공정", "장비", "포장",
      "테이크아웃", "OEM 난도", "시즌 확장", "비교 제품", "모방 위험", "예상 문제", "개선안",
      ...SCORE_WEIGHTS.map(w => `${w.label}(/${w.max})`), ...SCORE_WEIGHTS.map(w => `${w.label} 근거`),
      "총점", "강제 탈락", "탈락 사유", "샘플 여부"];
    const rows = [headers].concat(cs.map(c => [
      c.id, c.name, c.status, c.concept, c.archetype, c.base, c.shape, c.structure, c.differencePoint, c.structuralHook,
      c.butterSaltMethod, c.waveExpression, c.expectedFlavor, c.expectedTexture, c.expectedCrossSection,
      c.shelfStability, c.process, c.equipment, c.packaging, c.takeoutFit, c.oemDifficulty, c.seasonPlan,
      c.compareProducts, c.imitationRisk, c.expectedIssues, c.improvements,
      ...SCORE_WEIGHTS.map(w => (c.scores && c.scores[w.key] ? c.scores[w.key].score : "")),
      ...SCORE_WEIGHTS.map(w => (c.scores && c.scores[w.key] ? c.scores[w.key].note : "")),
      candidateTotal(c), candidateKnockedOut(c) ? (c.knockouts || []).join("; ") : "", c.knockoutNote, c.isSample ? "샘플" : ""
    ]));
    downloadFile(`후보목록_${today()}.csv`, csvStringify(rows), "text/csv");
  },

  /* ---------- 중복 검사·병합 ---------- */
  async findDuplicates() {
    const products = await DB.getAll("products");
    const map = {};
    products.forEach(p => {
      const key = (p.name || "").replace(/\s/g, "") + "@" + (p.storeName || "").replace(/\s/g, "");
      (map[key] = map[key] || []).push(p);
    });
    const dups = Object.values(map).filter(g => g.length > 1);
    const out = document.getElementById("io-dup");
    if (!dups.length) { out.innerHTML = '<span class="badge ok">중복 후보 없음</span>'; return; }
    out.innerHTML = dups.map(g => `
      <div class="card" style="margin-bottom:8px">
        <b>${esc(g[0].name)}</b> — ${esc(g[0].storeName || "")} (${g.length}건)
        <div class="mt8">
          ${g.map(p => `<label style="display:block;font-size:12px;cursor:pointer">
            <input type="radio" name="dup-${esc(g[0].id)}" value="${p.id}" ${p === g[0] ? "checked" : ""}>
            ${esc(p.id)} · 확인일 ${esc(p.saleCheckedDate || "-")} · ${esc(p.verifyStatus || "미확인")} · ${fmtPrice(p.price)}
          </label>`).join("")}
        </div>
        <button class="btn small brown mt8" onclick="Views.data.merge('${g.map(p => p.id).join(",")}', 'dup-${esc(g[0].id)}')">
          선택한 건을 남기고 병합</button>
      </div>`).join("");
  },

  async merge(idsCsv, radioName) {
    const ids = idsCsv.split(",");
    const keepId = document.querySelector(`input[name="${radioName}"]:checked`)?.value || ids[0];
    if (!(await confirmDialog("선택한 제품을 남기고 나머지를 병합·삭제합니다. 빈 항목은 다른 건의 값으로 채워지고, 이미지는 모두 이전됩니다."))) return;
    const keep = await DB.get("products", keepId);
    for (const id of ids.filter(x => x !== keepId)) {
      const other = await DB.get("products", id);
      if (!other) continue;
      Object.keys(other).forEach(k => {
        if ((keep[k] === "" || keep[k] === null || keep[k] === undefined) && other[k] !== "" && other[k] !== null) keep[k] = other[k];
      });
      const imgs = await DB.imagesByProduct(id);
      for (const img of imgs) { img.productId = keepId; await DB.put("images", img); }
      await DB.del("products", id);
    }
    keep.updatedAt = nowIso();
    await DB.put("products", keep);
    toast("병합이 완료되었습니다: " + keepId);
    this.findDuplicates();
    refreshDataStatus();
  },

  /* ---------- 수집 데이터 불러오기 ----------
     1순위: 조사데이터_스냅샷.json (이미지·매장·후보까지 전부 포함)
     2순위: 수집데이터_전체.csv (제품·매장만) */
  async loadCollected() {
    try {
      const resp = await fetch("조사데이터_스냅샷.json?t=" + Date.now());
      if (resp.ok) {
        const data = await resp.json();
        await DB.importAll(data, { replace: false });
        toast(`스냅샷 불러오기 완료 — 매장 ${(data.stores || []).length} · 제품 ${(data.products || []).length} · 이미지 ${(data.images || []).length}`);
        refreshDataStatus();
        goto("dashboard");
        return;
      }
    } catch (e) { /* 스냅샷 없으면 CSV로 진행 */ }

    let text;
    try {
      const resp = await fetch("수집데이터_전체.csv?t=" + Date.now());
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      text = await resp.text();
    } catch (e) {
      toast("수집 데이터 파일을 읽을 수 없습니다. start.bat으로 실행했는지 확인하세요. (" + e.message + ")", true);
      return;
    }
    const res = await this.importRows("product", csvParse(text));
    toast(`수집 데이터 불러오기 완료 — 제품 ${res.added}건 추가, 중복 ${res.skipped}건 건너뜀`);
    refreshDataStatus();
    goto("dashboard");
  },

  /* 평가가 끝난 시사이드브루 후보를 불러온다 (후보데이터.json) */
  async loadCandidates() {
    let list;
    try {
      const resp = await fetch("후보데이터.json?t=" + Date.now());
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      list = await resp.json();
    } catch (e) {
      toast("후보 데이터 파일을 읽을 수 없습니다. (" + e.message + ")", true);
      return;
    }
    const existing = await DB.getAll("candidates");
    const seen = new Set(existing.map(c => c.name.replace(/\s/g, "")));
    let added = 0, skipped = 0;
    for (const c of list) {
      if (seen.has(c.name.replace(/\s/g, ""))) { skipped++; continue; }
      await DB.put("candidates", {
        ...c,
        id: await DB.nextId("candidate"),
        isSample: false,
        createdAt: nowIso(), updatedAt: nowIso()
      });
      added++;
    }
    toast(`후보 ${added}건 등록, 중복 ${skipped}건 건너뜀`);
    refreshDataStatus();
    goto("candidates");
  },

  /* 브라우저 데이터를 프로젝트 폴더에 파일로 저장 (백업 + 다른 브라우저 이전용) */
  async saveSnapshot() {
    const data = await DB.exportAll();
    try {
      const r = await fetch("api/snapshot", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }).then(x => x.json());
      if (r.ok) toast(`서버 폴더에 저장 완료 — ${r.file} (${Math.round(r.bytes / 1024)}KB)`);
      else toast("저장 실패: " + (r.error || "알 수 없는 오류"), true);
    } catch (e) {
      toast("저장 실패 — start.bat(server.py)으로 실행했는지 확인하세요.", true);
    }
  },

  /* ---------- 샘플/초기화 ---------- */
  async seedSample() {
    await seedSampleData();
    toast("샘플 데이터가 등록되었습니다. 모든 샘플에는 [샘플] 표기가 붙습니다.");
    goto("dashboard");
  },
  async clearSample() {
    if (!(await confirmDialog("[샘플] 표기가 있는 매장·제품·이미지·후보를 모두 삭제할까요?"))) return;
    await removeSampleData();
    toast("샘플 데이터가 삭제되었습니다.");
    goto("data");
  },
  async wipeAll() {
    if (!(await confirmDialog("정말 모든 데이터를 삭제할까요? 백업이 없으면 복구할 수 없습니다."))) return;
    if (!(await confirmDialog("마지막 확인: 매장·제품·이미지·후보 데이터가 전부 삭제됩니다."))) return;
    await Promise.all([DB.clear("stores"), DB.clear("products"), DB.clear("images"), DB.clear("candidates")]);
    toast("모든 데이터가 삭제되었습니다.");
    goto("dashboard");
  }
};
