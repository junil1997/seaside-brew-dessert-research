window.Views = window.Views || {};

/* 자동 수집 도우미 — 네이버 공식 검색 API (블로그·지역·웹문서)
   원칙: 공개 API만 사용, 결과는 '수집 후보'일 뿐 판매 여부를 확정하지 않음(미확인 처리),
   원문 링크·수집일 보존, 개인정보 수집 안 함 */
Views.collector = {
  _results: [],
  _lastQuery: "",
  _lastKind: "blog",
  _apiBase: null,

  /* 정적 호스팅(GitHub Pages)에서 기본으로 쓰는 수집 프록시.
     화면에서 다른 주소를 저장하면 그 값이 우선한다. */
  DEFAULT_WORKER: "https://seaside-brew-collect.seasidebrew.workers.dev",

  /* 수집 요청을 보낼 주소.
     - 로컬(start.bat)에서 열었으면 같은 서버의 api/naver
     - 그 외에는 저장된 Worker 주소, 없으면 기본 Worker */
  async apiBase() {
    if (this._apiBase !== null) return this._apiBase;
    const rec = await DB.get("meta", "apiBase");
    const saved = rec && rec.value ? String(rec.value).replace(/\/+$/, "") : "";
    const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
    this._apiBase = saved ? saved + "/naver"
      : isLocal ? "api/naver"
      : this.DEFAULT_WORKER + "/naver";
    return this._apiBase;
  },
  async setApiBase(url) {
    const clean = String(url || "").trim().replace(/\/+$/, "");
    await DB.put("meta", { key: "apiBase", value: clean });
    this._apiBase = null;
    return clean;
  },
  async api(path) {
    const base = await this.apiBase();
    if (!base) throw new Error("수집 서버 주소가 설정되지 않았습니다.");
    return `${base}/${path}`;
  },

  stripTags(s) {
    return String(s || "").replace(/<[^>]*>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'");
  },
  fmtPostdate(d) {
    return d && d.length === 8 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` : (d || "");
  },

  async render(el) {
    const rec = await DB.get("meta", "apiBase");
    const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
    const currentBase = rec && rec.value ? rec.value : (isLocal ? "" : this.DEFAULT_WORKER);
    let status = null;
    try { status = await fetch(await this.api("status")).then(r => r.ok ? r.json() : null); } catch (e) { /* 서버 미연결 */ }

    el.innerHTML = `
      <div class="view-header">
        <div>
          <div class="view-title">자동 수집 도우미 (네이버 검색 API)</div>
          <div class="view-desc">네이버 공식 오픈API로 수집 후보를 찾습니다 · 결과는 판매 확정이 아니라 "확인이 필요한 후보"입니다</div>
        </div>
      </div>

      <div class="card small-note">
        수집 원칙: 공개 API만 사용 · 원문 링크와 수집일 보존 · 판매 여부는 임의로 확정하지 않고 <b>미확인</b>으로 등록 ·
        개인정보 수집 없음 · API 키는 ${status && status.mode === "worker"
          ? "Cloudflare Worker 시크릿에만 저장되며 브라우저로 내려오지 않습니다"
          : "내 PC의 <code>naver_api_config.json</code>에만 저장됩니다"}.
      </div>

      ${status && status.publicMode ? `
      <div class="card" style="border-color:var(--brown);background:#fffdf6">
        <h3>공유(읽기 전용) 모드입니다</h3>
        <p class="muted">외부 공유용으로 열린 주소에서는 수집·저장 기능이 꺼져 있습니다.
        조사 결과 열람과 필터·비교·보고서는 모두 사용할 수 있습니다.<br>
        수집을 실행하려면 담당자 PC에서 <code>start.bat</code>으로 실행한 로컬 주소를 이용하세요.</p>
      </div>` : status === null ? `
      <div class="card" style="border-color:var(--danger)">
        <h3>수집 서버에 연결되지 않았습니다</h3>
        <p class="muted mb8">수집 기능은 네이버 API를 중계할 서버가 필요합니다. 방법은 두 가지입니다.</p>
        <ol class="muted" style="margin-left:18px;font-size:12.5px">
          <li><b>내 PC에서 실행</b> — <code>start.bat</code>으로 열면 별도 설정 없이 바로 동작합니다.</li>
          <li><b>고정 주소에서 사용</b> — Cloudflare Worker를 배포하고 아래에 그 주소를 넣으세요.
            (<code>worker/</code> 폴더 참고, 배포는 <code>npx wrangler deploy</code>)</li>
        </ol>
        <div class="form-grid mt8">
          ${fText("nv-apibase", "수집 서버(Worker) 주소", currentBase, { placeholder: "https://seaside-brew-collect.<계정>.workers.dev", full: true })}
        </div>
        <button class="btn brown mt8" onclick="Views.collector.saveApiBase()">주소 저장</button>
        ${currentBase ? `<button class="btn secondary mt8" onclick="Views.collector.saveApiBase(true)">주소 삭제</button>` : ""}
      </div>` : `

      ${status.mode === "worker" ? `
      <div class="card" style="border-color:var(--ok)">
        <h3>수집 서버 연결됨 <span class="badge ok">Cloudflare Worker</span></h3>
        <p class="muted">고정 주소에서도 수집이 동작합니다. API 키는 Worker에만 저장되어 브라우저로 내려오지 않습니다.<br>
          연결 주소: <code>${esc(currentBase)}</code></p>
        <button class="btn small secondary" onclick="Views.collector.saveApiBase(true)">연결 해제</button>
      </div>` : ""}

      ${status.mode === "worker" ? "" : `
      <div class="card" id="nv-keycard">
        <h3>1) API 키 설정 ${status.configured
          ? `<span class="badge ok">설정됨 (${status.mode === "legacy" ? "구 개발자센터" : "API HUB"})</span>`
          : '<span class="badge danger">미설정</span>'}</h3>
        <p class="muted mb8"><b>2026년 7월부터 네이버 검색 API 신규 발급은 "NAVER API HUB"(네이버클라우드)에서만 가능합니다.</b>
          구 개발자센터(developers.naver.com)에서는 새 앱에 검색 API를 추가할 수 없습니다
          ("신규로 등록할 수 없는 API" 오류). 예전에 발급받아 둔 구 키가 있는 경우에만 아래에서 [구 개발자센터]를 선택하세요.</p>
        <ol class="muted" style="margin-left:18px;font-size:12.5px">
          <li><a class="ext" href="https://www.ncloud.com/" target="_blank" rel="noopener">ncloud.com</a>에서 네이버클라우드 계정 생성 (네이버 계정으로 가입 가능)</li>
          <li>콘솔 접속 → 상품에서 <b>NAVER API HUB</b> 검색 → 이용 신청</li>
          <li>API HUB 콘솔에서 <b>Application 생성</b> → <b>Search API</b>(블로그·지역 등) 선택</li>
          <li>발급된 <b>API Key ID</b>와 <b>API Key</b>를 아래에 붙여넣기</li>
        </ol>
        <p class="small-note">현재 무료 (월 최대 775,000건, 초당 50회). 유료 전환 시 네이버가 별도 공지 예정.</p>
        <div class="form-grid mt8">
          ${fSelect("nv-mode", "발급처", ["NAVER API HUB (신규·권장)", "구 개발자센터 (기존 키)"],
            status.mode === "legacy" ? "구 개발자센터 (기존 키)" : "NAVER API HUB (신규·권장)", { allowEmpty: false })}
          ${fText("nv-cid", "API Key ID (Client ID)", "")}
          ${fText("nv-secret", "API Key (Client Secret)", "")}
        </div>
        <button class="btn brown mt8" onclick="Views.collector.saveKeys()">키 저장</button>
      </div>`}

      <div class="card">
        <h3>2) 검색</h3>
        <div class="form-grid">
          ${fText("nv-q", "검색어", this._lastQuery, { placeholder: "예: 광안리 버터솔트, 해운대 소금빵, 강릉 구움과자" })}
          ${fSelect("nv-kind", "검색 종류", ["블로그(제품·후기 찾기)", "지역(매장 찾기)", "이미지(제품 사진 찾기)", "웹문서"],
            { blog: "블로그(제품·후기 찾기)", local: "지역(매장 찾기)", image: "이미지(제품 사진 찾기)", webkr: "웹문서" }[this._lastKind], { allowEmpty: false })}
          ${fSelect("nv-display", "결과 수", ["10", "20", "30", "50"], "20", { allowEmpty: false, hint: "지역 검색은 API 제한으로 최대 5건" })}
          ${fSelect("nv-sort", "정렬", ["정확도순", "최신순"], "정확도순", { allowEmpty: false })}
        </div>
        <button class="btn brown mt8" onclick="Views.collector.search()">검색 실행</button>
        <span class="small-note" id="nv-status" style="margin-left:10px"></span>
      </div>

      <div class="card">
        <h3>지역 일괄 매장 수집</h3>
        <p class="muted mb8">여러 지역 × 키워드를 한 번에 검색해 매장을 대량 등록합니다(지역당 최대 5건 — 네이버 API 제한).
          주소로 지역이 자동 판정되고, 해변 지명은 <b>해변 관광상권</b>으로 분류됩니다. 나머지는 상권 미지정으로 남으니 매장 DB에서 확인하세요.</p>
        <div class="form-grid">
          ${fArea("nv-sweep-areas", "지역 목록 (쉼표 또는 줄바꿈 구분)",
            "광안리, 민락동, 해운대, 송정, 기장, 서면, 전포, 남포동, 영도, 대연동, 강릉, 안목해변, 경포, 속초, 양양, 동해, 제주시, 서귀포, 애월, 함덕, 성산, 협재, 통영, 거제, 남해, 창원, 포항, 영일대, 경주, 여수, 순천, 목포, 군산, 전주, 대전, 태안, 대천, 인천, 영종도, 을왕리, 강화, 성수, 연남, 망원, 익선동, 압구정")}
          ${fArea("nv-sweep-kw", "키워드 (쉼표 구분)", "베이커리, 디저트, 빵집, 구움과자")}
        </div>
        <button class="btn brown mt8" onclick="Views.collector.runSweep()">일괄 수집 실행</button>
        <button class="btn secondary mt8" onclick="Views.collector.repairRegions()">주소 기준 지역 일괄 보정</button>
        <span class="small-note" id="nv-sweep-status" style="margin-left:10px"></span>
      </div>

      <div class="card">
        <h3>이미지 자동 수집 (일괄)</h3>
        <p class="muted mb8">이미지가 없는 모든 제품에 대해 '매장명 + 제품명'으로 이미지를 검색해 대표 사진을 1건씩 연결합니다.
          이미지는 복제하지 않고 원본 URL로 링크하며, 권한 미확인 메모가 함께 기록됩니다.
          검색 결과가 없으면 해당 제품은 <b>이미지 미확보</b>로 남습니다.</p>
        <button class="btn" onclick="Views.collector.autoAttachImages()">이미지 없는 제품에 자동 연결</button>
        <span class="small-note" id="nv-auto-status" style="margin-left:10px"></span>
      </div>

      <div id="nv-results"></div>`}`;

    const q = document.getElementById("nv-q");
    if (q) q.addEventListener("keydown", e => { if (e.key === "Enter") this.search(); });
    if (this._results.length && status && status.configured) this.renderResults();
  },

  async saveApiBase(clear) {
    if (clear) {
      await this.setApiBase("");
      toast("수집 서버 주소를 삭제했습니다.");
      goto("collector");
      return;
    }
    const url = gv("nv-apibase");
    if (!url) { toast("Worker 주소를 입력하세요.", true); return; }
    if (!/^https?:\/\//i.test(url)) { toast("https:// 로 시작하는 전체 주소를 입력하세요.", true); return; }
    const saved = await this.setApiBase(url);
    // 저장 전에 실제로 연결되는지 확인
    try {
      const r = await fetch(`${saved}/naver/status`).then(x => x.json());
      if (r.configured) toast("연결 확인 — 수집 서버가 정상 동작합니다.");
      else toast("연결은 됐지만 Worker에 네이버 API 키가 없습니다. wrangler secret put 으로 등록하세요.", true);
    } catch (e) {
      toast("주소는 저장했지만 연결에 실패했습니다. 주소와 배포 상태를 확인하세요.", true);
    }
    goto("collector");
  },

  async saveKeys() {
    const clientId = gv("nv-cid"), clientSecret = gv("nv-secret");
    const mode = gv("nv-mode").startsWith("구") ? "legacy" : "hub";
    if (!clientId || !clientSecret) { toast("API Key ID와 API Key를 모두 입력하세요.", true); return; }
    const r = await fetch("api/naver/config", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId, clientSecret, mode })
    }).then(x => x.json()).catch(e => ({ error: String(e) }));
    if (r.ok) { toast("API 키가 저장되었습니다."); goto("collector"); }
    else toast("저장 실패: " + (r.error || "알 수 없는 오류"), true);
  },

  async search() {
    const query = gv("nv-q");
    if (!query) { toast("검색어를 입력하세요.", true); return; }
    const kindLabel = gv("nv-kind");
    const kind = kindLabel.startsWith("지역") ? "local"
      : kindLabel.startsWith("이미지") ? "image"
      : kindLabel.startsWith("웹문서") ? "webkr" : "blog";
    const display = kind === "local" ? "5" : gv("nv-display");
    const sort = kind === "local"
      ? (gv("nv-sort") === "최신순" ? "comment" : "random")
      : kind === "image" ? "sim"
      : (gv("nv-sort") === "최신순" ? "date" : "sim");
    this._lastQuery = query; this._lastKind = kind;

    const st = document.getElementById("nv-status");
    st.textContent = "검색 중…";
    const params = new URLSearchParams({ query, display, sort });
    const r = await fetch(await this.api(`${kind}?${params}`)).then(x => x.json()).catch(e => ({ error: String(e) }));
    if (r.error) { st.textContent = ""; toast(r.error, true); return; }

    this._results = (r.items || []).map(it => ({ ...it, kind, query, checked: false }));
    st.textContent = `총 ${r.total ?? this._results.length}건 중 ${this._results.length}건 표시 · 수집일 ${today()}`;
    this.renderResults();
  },

  async renderResults() {
    const el = document.getElementById("nv-results");
    if (!el) return;
    if (this._results.length && this._results[0].kind === "image") return this.renderImageResults(el);
    if (!this._results.length) {
      el.innerHTML = `<div class="empty-state">결과가 없습니다.<br>
        <span class="small-note">결과가 없다는 것은 "전국에 없다"가 아니라 <b>현재 검색에서 미확인</b>이라는 뜻입니다. 검색어를 바꿔 다시 시도하세요.</span></div>`;
      return;
    }
    const isLocal = this._results[0].kind === "local";
    el.innerHTML = `
      <div class="card">
        <h3>3) 결과 — 검토 후 등록 <span class="small-note">(${isLocal ? "지역 검색: 매장으로 등록" : "블로그·웹: 출처로 삼아 제품 등록"})</span></h3>
        <div class="table-wrap"><table class="data">
          <tr><th><input type="checkbox" onclick="Views.collector.toggleAll(this.checked)"></th>
            <th>제목</th>${isLocal ? "<th>분류</th><th>주소</th>" : "<th>요약</th><th>작성자</th><th>날짜</th>"}<th>원문</th><th>등록</th></tr>
          ${this._results.map((it, i) => `<tr>
            <td><input type="checkbox" class="nv-chk" data-i="${i}" ${it.checked ? "checked" : ""}></td>
            <td style="max-width:280px"><b>${esc(this.stripTags(it.title))}</b></td>
            ${isLocal
              ? `<td>${esc(it.category || "-")}</td><td class="small-note">${esc(it.roadAddress || it.address || "-")}</td>`
              : `<td class="small-note" style="max-width:340px">${esc(this.stripTags(it.description))}</td>
                 <td>${esc(it.bloggername || "-")}</td><td>${esc(this.fmtPostdate(it.postdate))}</td>`}
            <td><a class="ext" href="${esc(it.link)}" target="_blank" rel="noopener">보기</a></td>
            <td>${isLocal
              ? `<button class="btn small" onclick="Views.collector.registerStore(${i})">매장 등록</button>`
              : `<button class="btn small" onclick="Views.collector.productFromSource(${i})">이 출처로 제품 등록</button>`}</td>
          </tr>`).join("")}
        </table></div>
        <div class="mt8">
          ${isLocal
            ? `<button class="btn brown" onclick="Views.collector.registerSelectedStores()">선택 매장 일괄 등록</button>`
            : `<button class="btn secondary" onclick="Views.collector.exportSourcesCsv()">선택 항목 출처 후보 CSV 내보내기</button>`}
        </div>
        <div class="small-note mt8">
          등록되는 데이터는 전부 <b>미확인</b> 상태로 저장됩니다. 원문을 열어 제품명·가격·판매 여부를 확인한 뒤
          제품 DB에서 확인 상태를 올려 주세요. 블로그 본문·이미지는 복제하지 않으며 링크로만 참조합니다.
        </div>
      </div>`;
    document.querySelectorAll(".nv-chk").forEach(chk =>
      chk.addEventListener("change", e => { this._results[Number(e.target.dataset.i)].checked = e.target.checked; }));
  },

  /* 이미지 검색 결과 — 제품에 연결해 등록 */
  async renderImageResults(el) {
    const t = APP.taxonomy;
    const products = await DB.getAll("products");
    const opts = products.map(p => `${p.id}|${p.name} (${p.storeName || "매장 미상"})`);
    el.innerHTML = `
      <div class="card">
        <h3>3) 이미지 결과 — 제품에 연결해 등록</h3>
        <div class="form-grid mb8">
          ${fSelect("nvi-product", "연결할 제품", opts, "", { emptyLabel: "- 제품 선택 -", full: true })}
          ${fSelect("nvi-type", "이미지 유형", t.imageTypes, "대표 외관", { allowEmpty: false })}
        </div>
        <div class="small-note mb8">
          이미지 파일을 복제하지 않고 <b>원본 URL을 링크로 참조</b>합니다. 네이버 이미지 검색 결과는 원본 게시물 주소를 제공하지 않으므로
          권한 메모에 '원본 게시물 미확인'이 자동 기록됩니다. 대외 보고서에는 공식 이미지 또는 사용 허락을 받은 이미지를 우선 사용하세요.
        </div>
        <div class="img-grid">
          ${this._results.map((it, i) => `
            <div class="img-card">
              <img class="thumb" src="${esc(it.thumbnail || it.link)}" alt="" loading="lazy"
                   onerror="this.outerHTML='<div class=&quot;noimg&quot;>이미지 로드 실패</div>'">
              <div class="meta">
                ${esc(this.stripTags(it.title).slice(0, 60))}<br>
                <a href="${esc(it.link)}" target="_blank" rel="noopener">원본 이미지</a><br>
                <button class="btn small brown mt8" onclick="Views.collector.attachImage(${i})">이 제품에 붙이기</button>
              </div>
            </div>`).join("")}
        </div>
      </div>`;
  },

  async attachImage(i) {
    const val = gv("nvi-product");
    if (!val) { toast("연결할 제품을 먼저 선택하세요.", true); return; }
    const productId = val.split("|")[0];
    const it = this._results[i];
    const product = await DB.get("products", productId);
    await DB.put("images", {
      id: await DB.nextId("image"), productId,
      type: gv("nvi-type") || "대표 외관",
      imageUrl: it.link, postUrl: "", author: "",
      checkedDate: today(),
      desc: this.stripTags(it.title).slice(0, 120),
      rightsNote: `네이버 이미지 검색 수집(검색어: ${it.query}) — 원본 게시물 미확인, 대외 사용 전 권리 확인 필요`,
      uploaded: false, dataUrl: null,
      isSample: !!(product && product.isSample), createdAt: nowIso()
    });
    toast(`이미지를 ${product ? product.name : productId}에 연결했습니다.`);
    refreshDataStatus();
  },

  /* 이미지가 없는 제품에 대해 '매장명 + 제품명'으로 자동 검색해 대표 이미지 1건씩 등록 */
  async autoAttachImages() {
    const [products, images] = await Promise.all([DB.getAll("products"), DB.getAll("images")]);
    const has = new Set(images.map(i => i.productId));
    const targets = products.filter(p => !has.has(p.id));
    if (!targets.length) { toast("이미 모든 제품에 이미지가 연결되어 있습니다."); return; }
    const st = document.getElementById("nv-auto-status");
    let ok = 0, fail = 0;
    for (let i = 0; i < targets.length; i++) {
      const p = targets[i];
      if (st) st.textContent = `수집 중… ${i + 1}/${targets.length} — ${p.name}`;
      const q = `${p.storeName || ""} ${p.name}`.replace(/\(.*?\)/g, "").trim();
      try {
        const r = await fetch(await this.api(`image?query=${encodeURIComponent(q)}&display=1&sort=sim`)).then(x => x.json());
        const it = r.items && r.items[0];
        if (!it) { fail++; continue; }
        await DB.put("images", {
          id: await DB.nextId("image"), productId: p.id, type: "대표 외관",
          imageUrl: it.link, postUrl: "", author: "",
          checkedDate: today(), desc: this.stripTags(it.title).slice(0, 120),
          rightsNote: `네이버 이미지 검색 자동 수집(검색어: ${q}) — 원본 게시물 미확인, 대외 사용 전 권리 확인 필요`,
          uploaded: false, dataUrl: null, isSample: !!p.isSample, createdAt: nowIso()
        });
        ok++;
      } catch (e) { fail++; }
    }
    if (st) st.textContent = `완료 — 등록 ${ok}건, 검색 결과 없음 ${fail}건`;
    toast(`이미지 자동 수집 완료: ${ok}건 등록`);
    refreshDataStatus();
  },

  /* ---------- 지역 일괄 매장 수집 (sweep) ---------- */
  BEACH_AREAS: ["광안리", "민락", "해운대", "송정", "다대포", "송도", "청사포", "일광", "임랑",
    "안목", "경포", "정동진", "속초", "양양", "낙산", "주문진", "동해", "삼척", "맹방",
    "애월", "함덕", "협재", "성산", "월정리", "김녕", "표선", "중문",
    "을왕리", "영종도", "왕산", "선재도", "대천", "만리포", "꽃지",
    "영일대", "구룡포", "월포", "장사", "상주은모래", "학동", "구조라", "와현"],

  // 주소 앞부분의 시·도 표기를 프로그램의 9개 권역으로 변환.
  // 네이버 주소는 "경상남도"처럼 전체 지명을 쓰므로 약칭과 전체 지명을 모두 등록한다.
  REGION_MAP: [
    ["부산", "부산"], ["서울", "서울"],
    ["인천", "경기·인천"], ["경기도", "경기·인천"], ["경기", "경기·인천"],
    ["강원", "강원"], ["제주", "제주"],
    ["대전", "대전·세종·충청"], ["세종", "대전·세종·충청"],
    ["충청남도", "대전·세종·충청"], ["충청북도", "대전·세종·충청"], ["충청", "대전·세종·충청"],
    ["충남", "대전·세종·충청"], ["충북", "대전·세종·충청"],
    ["광주", "광주·전라"], ["전라남도", "광주·전라"], ["전라북도", "광주·전라"],
    ["전북특별자치도", "광주·전라"], ["전라", "광주·전라"], ["전남", "광주·전라"], ["전북", "광주·전라"],
    ["대구", "대구·경북"], ["경상북도", "대구·경북"], ["경북", "대구·경북"],
    ["울산", "울산·경남"], ["경상남도", "울산·경남"], ["경남", "울산·경남"]
  ],

  regionFromAddress(addr) {
    const a = String(addr || "");
    for (const [key, region] of this.REGION_MAP) if (a.includes(key)) return region;
    return "";
  },
  tradeAreaFromQuery(q) {
    return this.BEACH_AREAS.some(b => q.includes(b)) ? "해변 관광상권" : "";
  },

  async sweepStores(areas, keywords, statusEl) {
    const existing = await DB.getAll("stores");
    const seen = new Set(existing.map(s => s.name.replace(/\s/g, "")));
    let added = 0, dup = 0, err = 0, done = 0;
    const totalQ = areas.length * keywords.length;

    for (const area of areas) {
      for (const kw of keywords) {
        done++;
        const q = `${area} ${kw}`;
        if (statusEl) statusEl.textContent = `수집 중… ${done}/${totalQ} — "${q}" (신규 ${added}건)`;
        let r;
        try {
          r = await fetch(await this.api(`local?query=${encodeURIComponent(q)}&display=5&sort=random`)).then(x => x.json());
        } catch (e) { err++; continue; }
        if (r.error) { err++; continue; }
        for (const it of (r.items || [])) {
          const name = this.stripTags(it.title);
          const key = name.replace(/\s/g, "");
          if (!name || seen.has(key)) { dup++; continue; }
          seen.add(key);
          const addr = it.roadAddress || it.address || "";
          await DB.put("stores", {
            id: await DB.nextId("store"), name, brand: "", branchName: "",
            address: addr,
            region: this.regionFromAddress(addr),
            tradeArea: this.tradeAreaFromQuery(q),
            storeType: "", website: "", sns: "", mapUrl: it.link || "",
            surveyDate: today(), lastChecked: today(),
            notes: `네이버 지역검색 일괄 수집 (검색어: ${q}) · 분류: ${it.category || "-"}` +
              (this.tradeAreaFromQuery(q) ? "" : " · 상권 유형 미지정 — 확인 필요"),
            isSample: false, createdAt: nowIso(), updatedAt: nowIso()
          });
          added++;
        }
      }
    }
    if (statusEl) statusEl.textContent = `완료 — 신규 매장 ${added}건, 중복 ${dup}건 건너뜀, 실패 ${err}건`;
    refreshDataStatus();
    return { added, dup, err };
  },

  /* 주소는 있는데 지역이 비어 있는 매장을 일괄 보정 */
  async repairRegions() {
    const stores = await DB.getAll("stores");
    let fixed = 0;
    for (const s of stores) {
      if (s.region || !s.address) continue;
      const region = this.regionFromAddress(s.address);
      if (region) { s.region = region; s.updatedAt = nowIso(); await DB.put("stores", s); fixed++; }
    }
    // 매장 지역이 채워졌으면 연결된 제품에도 반영
    const products = await DB.getAll("products");
    const byId = Object.fromEntries((await DB.getAll("stores")).map(s => [s.id, s]));
    for (const p of products) {
      const s = byId[p.storeId];
      if (s && s.region && !p.region) { p.region = s.region; await DB.put("products", p); }
    }
    toast(`지역 보정 완료 — ${fixed}건`);
    refreshDataStatus();
    return fixed;
  },

  async runSweep() {
    const areas = gv("nv-sweep-areas").split(/[,\n]/).map(s => s.trim()).filter(Boolean);
    const keywords = gv("nv-sweep-kw").split(/[,\n]/).map(s => s.trim()).filter(Boolean);
    if (!areas.length || !keywords.length) { toast("지역과 키워드를 입력하세요.", true); return; }
    const total = areas.length * keywords.length;
    if (!(await confirmDialog(`${areas.length}개 지역 × ${keywords.length}개 키워드 = ${total}회 검색을 실행합니다. 지역당 최대 5건씩 수집됩니다. 계속할까요?`))) return;
    const st = document.getElementById("nv-sweep-status");
    const res = await this.sweepStores(areas, keywords, st);
    toast(`일괄 수집 완료 — 신규 매장 ${res.added}건`);
  },

  toggleAll(on) {
    this._results.forEach(r => r.checked = on);
    document.querySelectorAll(".nv-chk").forEach(c => c.checked = on);
  },

  async _storeFromItem(it) {
    const name = this.stripTags(it.title);
    const all = await DB.getAll("stores");
    if (all.find(s => s.name.replace(/\s/g, "") === name.replace(/\s/g, ""))) return null; // 중복 건너뜀
    const rec = {
      id: await DB.nextId("store"), name, brand: "", branchName: "",
      address: it.roadAddress || it.address || "", region: "", tradeArea: "",
      storeType: "", website: "", sns: "", mapUrl: it.link || "",
      surveyDate: today(), lastChecked: today(),
      notes: `네이버 지역검색 수집 (검색어: ${it.query}) · 분류: ${it.category || "-"} · 지역·상권 직접 지정 필요`,
      isSample: false, createdAt: nowIso(), updatedAt: nowIso()
    };
    await DB.put("stores", rec);
    return rec;
  },

  async registerStore(i) {
    const rec = await this._storeFromItem(this._results[i]);
    toast(rec ? `매장 등록: ${rec.name} (${rec.id}) — 지역·상권을 매장 DB에서 지정하세요.` : "같은 이름의 매장이 이미 있어 건너뛰었습니다.");
    refreshDataStatus();
  },

  async registerSelectedStores() {
    const sel = this._results.filter(r => r.checked);
    if (!sel.length) { toast("선택된 항목이 없습니다.", true); return; }
    let added = 0, skipped = 0;
    for (const it of sel) (await this._storeFromItem(it)) ? added++ : skipped++;
    toast(`매장 ${added}건 등록, 중복 ${skipped}건 건너뜀 — 매장 DB에서 지역·상권을 지정하세요.`);
    refreshDataStatus();
  },

  async productFromSource(i) {
    const it = this._results[i];
    await Views.products.openForm(null, {
      description: `수집 출처 제목: ${this.stripTags(it.title)}`,
      memo: `네이버 ${it.kind === "webkr" ? "웹문서" : "블로그"} 검색 수집 (검색어: ${it.query}). 원문을 확인해 제품명·가격·판매 여부를 검증할 것.`,
      verifyStatus: "미확인",
      sourceType: it.kind === "webkr" ? "기타" : "블로그",
      sourceUrl: it.link || "",
      sourceCheckedDate: today(),
      onSale: "미확인"
    });
  },

  exportSourcesCsv() {
    const sel = this._results.filter(r => r.checked);
    if (!sel.length) { toast("선택된 항목이 없습니다.", true); return; }
    const rows = [["검색어", "제목", "요약", "작성자", "작성일", "원문 URL", "수집일"]].concat(sel.map(it => [
      it.query, this.stripTags(it.title), this.stripTags(it.description || ""),
      it.bloggername || "", this.fmtPostdate(it.postdate), it.link || "", today()
    ]));
    downloadFile(`출처후보_${this._lastQuery}_${today()}.csv`, csvStringify(rows), "text/csv");
    toast("출처 후보 CSV를 내려받았습니다.");
  }
};
