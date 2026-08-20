/**
 * SEASIDE BREW 수집 프록시 (Cloudflare Worker)
 *
 * 고정 주소(GitHub Pages)에서도 네이버 검색 API 수집이 되도록 중계한다.
 * API 키는 Worker 시크릿에만 저장되며 브라우저로 내려가지 않는다.
 *
 * 배포:
 *   npx wrangler deploy
 *   npx wrangler secret put NAVER_KEY_ID
 *   npx wrangler secret put NAVER_KEY
 *
 * 엔드포인트:
 *   GET /naver/status
 *   GET /naver/{blog|local|image|webkr|news}?query=...&display=..&sort=..
 */

const ENDPOINTS = {
  blog:  "https://naverapihub.apigw.ntruss.com/search/v1/blog",
  local: "https://naverapihub.apigw.ntruss.com/search/v1/local",
  image: "https://naverapihub.apigw.ntruss.com/search/v1/image",
  webkr: "https://naverapihub.apigw.ntruss.com/search/v1/webkr",
  news:  "https://naverapihub.apigw.ntruss.com/search/v1/news",
};
const ALLOWED_PARAMS = ["query", "display", "start", "sort"];
const MAX_DISPLAY = 100;

/* 이 Worker를 호출할 수 있는 출처. ALLOWED_ORIGINS 변수로 덮어쓸 수 있다. */
const DEFAULT_ORIGINS = [
  "https://junil1997.github.io",
  "http://localhost:8574",
  "http://127.0.0.1:8574",
];

function allowedOrigins(env) {
  if (env.ALLOWED_ORIGINS) {
    return env.ALLOWED_ORIGINS.split(",").map(s => s.trim()).filter(Boolean);
  }
  return DEFAULT_ORIGINS;
}

function corsHeaders(origin, env) {
  const list = allowedOrigins(env);
  const ok = origin && list.includes(origin);
  return {
    "Access-Control-Allow-Origin": ok ? origin : list[0],
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

function json(body, status, origin, env) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(origin, env),
    },
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin, env) });
    }
    if (request.method !== "GET") {
      return json({ error: "GET 요청만 지원합니다." }, 405, origin, env);
    }

    // 브라우저에서 오는 요청이면 허용된 출처만 통과 (다른 사이트가 몰래 쓰는 것 차단)
    if (origin && !allowedOrigins(env).includes(origin)) {
      return json({ error: "허용되지 않은 출처입니다: " + origin }, 403, origin, env);
    }

    const path = url.pathname.replace(/^\/+|\/+$/g, "").split("/");
    if (path[0] !== "naver") {
      return json({ error: "SEASIDE BREW 수집 프록시입니다. /naver/status 로 확인하세요." }, 404, origin, env);
    }

    const configured = Boolean(env.NAVER_KEY_ID && env.NAVER_KEY);

    if (path[1] === "status") {
      return json({ configured, mode: "worker", proxy: true }, 200, origin, env);
    }

    const kind = path[1];
    if (!ENDPOINTS[kind]) {
      return json({ error: "지원하지 않는 검색 종류: " + kind }, 404, origin, env);
    }
    if (!configured) {
      return json({ error: "Worker에 네이버 API 키가 설정되지 않았습니다. wrangler secret put NAVER_KEY_ID / NAVER_KEY 를 실행하세요." }, 400, origin, env);
    }

    const params = new URLSearchParams();
    for (const k of ALLOWED_PARAMS) {
      const v = url.searchParams.get(k);
      if (v === null || v === "") continue;
      if (k === "display") {
        const n = Math.min(parseInt(v, 10) || 10, MAX_DISPLAY);
        params.set(k, String(n));
      } else {
        params.set(k, v);
      }
    }
    if (!params.get("query")) {
      return json({ error: "query 파라미터가 필요합니다." }, 400, origin, env);
    }

    let upstream;
    try {
      upstream = await fetch(`${ENDPOINTS[kind]}?${params}`, {
        headers: {
          "X-NCP-APIGW-API-KEY-ID": env.NAVER_KEY_ID,
          "X-NCP-APIGW-API-KEY": env.NAVER_KEY,
        },
      });
    } catch (e) {
      return json({ error: "네이버 API에 연결할 수 없습니다: " + e.message }, 502, origin, env);
    }

    const text = await upstream.text();
    if (!upstream.ok) {
      let msg = text;
      try {
        const d = JSON.parse(text);
        msg = d.errorMessage || (d.error && d.error.message) || text;
      } catch (e) { /* 원문 그대로 사용 */ }
      if (upstream.status === 401 || upstream.status === 403) {
        msg = "인증 실패 — Worker에 등록된 키를 확인하세요. (" + msg + ")";
      } else if (upstream.status === 429) {
        msg = "호출 한도 초과 — 잠시 후 다시 시도하세요.";
      }
      return json({ error: msg }, upstream.status, origin, env);
    }

    return new Response(text, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        ...corsHeaders(origin, env),
      },
    });
  },
};
