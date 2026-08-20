/* 개발 검증용 샘플 데이터
   ─ 모든 레코드는 isSample: true 이며 화면에 [샘플] 배지로 표시된다.
   ─ 매장·제품·가격·출처는 전부 가상의 예시이다. 실제 존재하는 매장/제품이 아니며,
     시장 판단의 근거로 사용해서는 안 된다. 기능 검증 후 [데이터 관리]에서 일괄 삭제할 것. */

const SAMPLE_DATA = (() => {
  const D = today();
  const stores = [
    { id: "S-9001", name: "[샘플] 가상베이커리 알파", brand: "가상베이커리", branchName: "본점", address: "(가상 주소) 부산 수영구 샘플로 1", region: "부산", tradeArea: "해변 관광상권", storeType: "베이커리 전문점", website: "", sns: "", mapUrl: "", surveyDate: D, lastChecked: D, notes: "샘플 데이터 — 실제 매장 아님", isSample: true },
    { id: "S-9002", name: "[샘플] 가상카페 브라보", brand: "가상카페", branchName: "해변점", address: "(가상 주소) 강원 강릉시 샘플길 2", region: "강원", tradeArea: "해변 관광상권", storeType: "대형 카페", website: "", sns: "", mapUrl: "", surveyDate: D, lastChecked: D, notes: "샘플 데이터 — 실제 매장 아님", isSample: true },
    { id: "S-9003", name: "[샘플] 가상디저트 찰리", brand: "가상디저트", branchName: "", address: "(가상 주소) 서울 마포구 샘플로 3", region: "서울", tradeArea: "골목상권", storeType: "디저트 전문점", website: "", sns: "", mapUrl: "", surveyDate: D, lastChecked: D, notes: "샘플 데이터 — 실제 매장 아님", isSample: true },
    { id: "S-9004", name: "[샘플] 가상제과 델타", brand: "가상제과", branchName: "백화점점", address: "(가상 주소) 서울 강남구 샘플로 4", region: "서울", tradeArea: "백화점·쇼핑몰", storeType: "백화점 입점 매장", website: "", sns: "", mapUrl: "", surveyDate: D, lastChecked: D, notes: "샘플 데이터 — 실제 매장 아님", isSample: true },
    { id: "S-9005", name: "[샘플] 가상브레드 에코", brand: "가상브레드", branchName: "제주점", address: "(가상 주소) 제주 제주시 샘플로 5", region: "제주", tradeArea: "일반 관광상권", storeType: "베이커리 전문점", website: "", sns: "", mapUrl: "", surveyDate: D, lastChecked: D, notes: "샘플 데이터 — 실제 매장 아님", isSample: true }
  ];

  const base = {
    onSale: "판매중", saleCheckedDate: D, verifyStatus: "사진·설명 기반 추정",
    sourceType: "기타", sourceUrl: "", sourceCheckedDate: D,
    isSeasonal: false, isRegionLimited: false, isSample: true,
    description: "샘플 데이터 — 실제 제품 아님"
  };
  const products = [
    { ...base, id: "P-9001", name: "[샘플] 버터솔트 브리오슈 바", storeId: "S-9001", storeName: "[샘플] 가상베이커리 알파", branchName: "본점", region: "부산", tradeArea: "해변 관광상권", price: 4800, base: "브리오슈", shape: "바", structure: "구움 필링", fillingMethod: "굽기 전 삽입", surfaceFinish: "브러싱", mainFlavor: "버터솔트", subFlavor: "꿀", texture: "겉바속촉", color: "골든브라운", displayType: "실온 진열", storageCond: "실온 가능(추정)", packaging: "개별 비닐 포장", takeoutFit: "상", flavorExt: "상", oemFeasibility: "중", difficulty: "중", visualScore: 4, diffScore: 3, opsScore: 4, visualFeature: "단면에 필링 곡선", structuralDiff: "바 형태 + 구움 필링", expectedIssues: "", memo: "" },
    { ...base, id: "P-9002", name: "[샘플] 소금버터 스콘", storeId: "S-9002", storeName: "[샘플] 가상카페 브라보", branchName: "해변점", region: "강원", tradeArea: "해변 관광상권", price: 4000, base: "스콘", shape: "원형", structure: "단일 구조", fillingMethod: "없음", surfaceFinish: "슈가·솔트 토핑", mainFlavor: "버터", subFlavor: "솔트", texture: "부서짐", color: "골든브라운", displayType: "실온 진열", storageCond: "실온 가능(추정)", packaging: "개별 비닐 포장", takeoutFit: "상", flavorExt: "중", oemFeasibility: "상", difficulty: "하", visualScore: 2, diffScore: 2, opsScore: 5, visualFeature: "", structuralDiff: "", expectedIssues: "부스러짐", memo: "" },
    { ...base, id: "P-9003", name: "[샘플] 크림 카스텔라 큐브", storeId: "S-9003", storeName: "[샘플] 가상디저트 찰리", branchName: "", region: "서울", tradeArea: "골목상권", price: 5500, base: "카스텔라", shape: "큐브", structure: "주입", fillingMethod: "굽기 후 주입", surfaceFinish: "없음", mainFlavor: "우유·연유", subFlavor: "바닐라", texture: "폭신", color: "아이보리", displayType: "냉장 진열", storageCond: "냉장 필수(추정)", packaging: "개별 상자", takeoutFit: "중", flavorExt: "상", oemFeasibility: "중", difficulty: "중", visualScore: 3, diffScore: 3, opsScore: 2, visualFeature: "", structuralDiff: "", expectedIssues: "냉장 필수", memo: "" },
    { ...base, id: "P-9004", name: "[샘플] 초코 파운드 슬라이스", storeId: "S-9004", storeName: "[샘플] 가상제과 델타", branchName: "백화점점", region: "서울", tradeArea: "백화점·쇼핑몰", price: 6000, base: "파운드", shape: "슬라이스", structure: "층(레이어)", fillingMethod: "없음", surfaceFinish: "글레이즈", mainFlavor: "초콜릿", subFlavor: "헤이즐넛", texture: "묵직", color: "브라운", displayType: "실온 진열", storageCond: "실온 가능(추정)", packaging: "개별 비닐 포장", takeoutFit: "상", flavorExt: "상", oemFeasibility: "상", difficulty: "하", visualScore: 3, diffScore: 2, opsScore: 5, visualFeature: "", structuralDiff: "", expectedIssues: "", memo: "" },
    { ...base, id: "P-9005", name: "[샘플] 감귤 마들렌 세트", storeId: "S-9005", storeName: "[샘플] 가상브레드 에코", branchName: "제주점", region: "제주", tradeArea: "일반 관광상권", price: 9000, base: "구움과자(피낭시에·마들렌 등)", shape: "돔", structure: "성형", fillingMethod: "없음", surfaceFinish: "글레이즈", mainFlavor: "감귤·한라봉", subFlavor: "버터", texture: "촉촉", color: "옐로", displayType: "실온 진열", storageCond: "실온 가능(추정)", packaging: "묶음 상자", takeoutFit: "상", flavorExt: "상", oemFeasibility: "상", difficulty: "하", isRegionLimited: true, visualScore: 3, diffScore: 2, opsScore: 5, visualFeature: "지역 과일 글레이즈", structuralDiff: "", expectedIssues: "", memo: "" },
    { ...base, id: "P-9006", name: "[샘플] 버터솔트 브리오슈 바 (유사)", storeId: "S-9002", storeName: "[샘플] 가상카페 브라보", branchName: "해변점", region: "강원", tradeArea: "해변 관광상권", price: 5200, base: "브리오슈", shape: "바", structure: "구움 필링", fillingMethod: "굽기 전 삽입", surfaceFinish: "글레이즈", mainFlavor: "버터솔트", subFlavor: "메이플", texture: "겉바속촉", color: "골든브라운", displayType: "실온 진열", storageCond: "실온 가능(추정)", packaging: "개별 비닐 포장", takeoutFit: "상", flavorExt: "상", oemFeasibility: "중", difficulty: "중", visualScore: 4, diffScore: 3, opsScore: 4, visualFeature: "", structuralDiff: "", expectedIssues: "", memo: "유사도 비교 검증용 샘플" }
  ];

  const candidates = [
    {
      id: "C-9001", name: "[샘플] 파도결 버터솔트 로프", concept: "브리오슈 로프의 단면에 S자 버터솔트 필링 결을 넣어 자르면 파도 흐름이 보이는 실온 진열형 시그니처.",
      archetype: "브리오슈 식빵", base: "브리오슈", shape: "로프", structure: "구움 필링 + 말기",
      differencePoint: "단면의 곡선 필링 결(샘플 설명)", structuralHook: "자를 때마다 다른 파도 단면",
      butterSaltMethod: "굽기 전 삽입 필링", waveExpression: "단면 필링의 S자 곡선",
      expectedFlavor: "버터솔트 + 꿀", expectedTexture: "겉바속촉", expectedCrossSection: "아이보리 바탕에 골든브라운 곡선",
      shelfStability: "실온 가능(추정 — 검증 필요)", process: "반죽 → 필링 시트 삽입 → 말기 → 굽기 → 슬라이스",
      equipment: "일반 오븐", packaging: "슬라이스 개별 포장", takeoutFit: "상", oemDifficulty: "중",
      seasonPlan: "필링 맛 교체(말차·흑임자·감귤)", compareProducts: "P-9001, P-9006",
      imitationRisk: "구움 필링 브리오슈류와 부분 유사", expectedIssues: "필링 수분 관리", improvements: "",
      status: "아이디어", knockouts: [], knockoutNote: "",
      scores: { pop: { score: 24, note: "샘플 근거" }, visual: { score: 19, note: "샘플 근거" }, diff: { score: 15, note: "샘플 근거" }, ops: { score: 12, note: "샘플 근거" }, brand: { score: 9, note: "샘플 근거" } },
      isSample: true
    },
    {
      id: "C-9002", name: "[샘플] 냉장 필수 크림 타워", concept: "강제 탈락 조건 검증용 샘플 후보 (생크림 다층 조립).",
      archetype: "케이크", base: "케이크", shape: "비정형", structure: "조립",
      differencePoint: "", structuralHook: "", butterSaltMethod: "기타", waveExpression: "",
      expectedFlavor: "생크림", expectedTexture: "크리미", expectedCrossSection: "",
      shelfStability: "냉장 필수", process: "", equipment: "", packaging: "", takeoutFit: "하", oemDifficulty: "상",
      seasonPlan: "", compareProducts: "", imitationRisk: "", expectedIssues: "이동 중 붕괴", improvements: "",
      status: "탈락", knockouts: ["냉장 진열이 필수인데 매장 운영 조건과 맞지 않음", "포장과 이동이 어려움"],
      knockoutNote: "샘플: 강제 탈락 동작 확인용",
      scores: { pop: { score: 25, note: "샘플" }, visual: { score: 22, note: "샘플" }, diff: { score: 14, note: "샘플" }, ops: { score: 4, note: "샘플" }, brand: { score: 5, note: "샘플" } },
      isSample: true
    }
  ];

  return { stores, products, candidates };
})();

async function seedSampleData() {
  await DB.bulkPut("stores", SAMPLE_DATA.stores);
  await DB.bulkPut("products", SAMPLE_DATA.products);
  await DB.bulkPut("candidates", SAMPLE_DATA.candidates);
}
async function removeSampleData() {
  const [stores, products, images, candidates] = await Promise.all([
    DB.getAll("stores"), DB.getAll("products"), DB.getAll("images"), DB.getAll("candidates")
  ]);
  const sampleProductIds = new Set(products.filter(p => p.isSample).map(p => p.id));
  for (const s of stores.filter(x => x.isSample)) await DB.del("stores", s.id);
  for (const p of products.filter(x => x.isSample)) await DB.del("products", p.id);
  for (const i of images.filter(x => x.isSample || sampleProductIds.has(x.productId))) await DB.del("images", i.id);
  for (const c of candidates.filter(x => x.isSample)) await DB.del("candidates", c.id);
}
