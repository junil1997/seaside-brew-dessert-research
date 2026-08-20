# -*- coding: utf-8 -*-
"""
SEASIDE BREW 시장조사 시스템 로컬 서버
- 정적 파일 서빙 + 네이버 오픈API 프록시(검색: 블로그/지역)
- 사용: python server.py  →  http://localhost:8574
- 네이버 API 키는 이 폴더의 naver_api_config.json 에 저장됨 (로컬 전용, 외부 전송 없음)
"""
import json
import os
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib import request as urlreq
from urllib import parse as urlparse
from urllib.error import HTTPError, URLError

BASE = os.path.dirname(os.path.abspath(__file__))
CONFIG_NAME = "naver_api_config.json"
CONFIG_PATH = os.path.join(BASE, CONFIG_NAME)
SNAPSHOT_NAME = "조사데이터_스냅샷.json"
PORT = int(os.environ.get("SEASIDE_PORT", "8574"))

# 공유(읽기 전용) 모드: SEASIDE_PUBLIC=1 로 실행하면
#  - 네이버 API 프록시 차단 (외부인이 내 API 호출 한도를 쓰지 못하도록)
#  - API 키 저장·스냅샷 저장 등 쓰기 요청 차단
# 외부 터널로 공개할 때 사용한다.
PUBLIC_MODE = os.environ.get("SEASIDE_PUBLIC") == "1"

# HTTP로 절대 내려주면 안 되는 파일 (API 키 등)
BLOCKED_FILES = {CONFIG_NAME.lower(), "server.py", "start.bat"}

# 구 개발자센터(2026-07 신규등록 종료, 기존 키는 2027-06까지) / 신규는 NAVER API HUB(네이버클라우드)
LEGACY_ENDPOINTS = {
    "blog": "https://openapi.naver.com/v1/search/blog.json",
    "local": "https://openapi.naver.com/v1/search/local.json",
    "webkr": "https://openapi.naver.com/v1/search/webkr.json",
    "image": "https://openapi.naver.com/v1/search/image",
    "news": "https://openapi.naver.com/v1/search/news.json",
}
HUB_ENDPOINTS = {
    "blog": "https://naverapihub.apigw.ntruss.com/search/v1/blog",
    "local": "https://naverapihub.apigw.ntruss.com/search/v1/local",
    "webkr": "https://naverapihub.apigw.ntruss.com/search/v1/webkr",
    "image": "https://naverapihub.apigw.ntruss.com/search/v1/image",
    "news": "https://naverapihub.apigw.ntruss.com/search/v1/news",
}
ALLOWED_PARAMS = {"query", "display", "start", "sort", "filter"}


def load_config():
    try:
        with open(CONFIG_PATH, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def save_config(data):
    with open(CONFIG_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE, **kwargs)

    def end_headers(self):
        # 앱 수정 시 브라우저가 옛 파일을 쓰지 않도록 캐시 방지
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        # API 호출만 간단히 로그
        if "/api/" in (args[0] if args else ""):
            super().log_message(fmt, *args)

    def _send_json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    # ---------- GET ----------
    def do_GET(self):
        parsed = urlparse.urlparse(self.path)
        # 민감 파일은 어떤 경우에도 내려주지 않는다
        name = os.path.basename(urlparse.unquote(parsed.path)).lower()
        if name in BLOCKED_FILES:
            self._send_json(403, {"error": "이 파일은 웹으로 제공되지 않습니다."})
            return

        if parsed.path == "/api/naver/status":
            if PUBLIC_MODE:
                self._send_json(200, {"configured": False, "mode": "hub", "publicMode": True})
                return
            cfg = load_config()
            self._send_json(200, {
                "configured": bool(cfg.get("clientId") and cfg.get("clientSecret")),
                "mode": cfg.get("mode", "hub"),
            })
            return
        if parsed.path.startswith("/api/naver/"):
            if PUBLIC_MODE:
                self._send_json(403, {"error": "공유(읽기 전용) 모드에서는 수집 기능을 쓸 수 없습니다."})
                return
            kind = parsed.path.rsplit("/", 1)[-1]
            if kind not in LEGACY_ENDPOINTS:
                self._send_json(404, {"error": "지원하지 않는 검색 종류: " + kind})
                return
            cfg = load_config()
            if not (cfg.get("clientId") and cfg.get("clientSecret")):
                self._send_json(400, {"error": "네이버 API 키가 설정되지 않았습니다."})
                return
            params = {k: v[0] for k, v in urlparse.parse_qs(parsed.query).items() if k in ALLOWED_PARAMS}
            if not params.get("query"):
                self._send_json(400, {"error": "query 파라미터가 필요합니다."})
                return
            mode = cfg.get("mode", "hub")
            if mode == "hub":
                url = HUB_ENDPOINTS[kind] + "?" + urlparse.urlencode(params)
                headers = {
                    "X-NCP-APIGW-API-KEY-ID": cfg["clientId"],
                    "X-NCP-APIGW-API-KEY": cfg["clientSecret"],
                }
            else:
                url = LEGACY_ENDPOINTS[kind] + "?" + urlparse.urlencode(params)
                headers = {
                    "X-Naver-Client-Id": cfg["clientId"],
                    "X-Naver-Client-Secret": cfg["clientSecret"],
                }
            req = urlreq.Request(url, headers=headers)
            try:
                with urlreq.urlopen(req, timeout=15) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                self._send_json(200, data)
            except HTTPError as e:
                try:
                    detail = json.loads(e.read().decode("utf-8"))
                except Exception:
                    detail = {}
                err_field = detail.get("error")
                if isinstance(err_field, dict):
                    err_field = err_field.get("message")
                msg = detail.get("errorMessage") or err_field or str(e)
                if e.code in (401, 403):
                    msg = "인증 실패 — 키와 발급처(API HUB/구 개발자센터) 선택을 확인하세요. (" + msg + ")"
                elif e.code == 429:
                    msg = "호출 한도 초과 — 잠시 후 다시 시도하세요."
                self._send_json(e.code, {"error": msg})
            except URLError as e:
                self._send_json(502, {"error": "네이버 API에 연결할 수 없습니다(인터넷 연결 확인): " + str(e.reason)})
            return
        super().do_GET()

    # ---------- POST ----------
    def do_POST(self):
        parsed = urlparse.urlparse(self.path)
        if PUBLIC_MODE:
            self._send_json(403, {"error": "공유(읽기 전용) 모드에서는 저장할 수 없습니다."})
            return
        if parsed.path == "/api/snapshot":
            # 브라우저에 저장된 전체 데이터를 프로젝트 폴더에 파일로 보관 (백업 + 다른 브라우저로 이전)
            try:
                length = int(self.headers.get("Content-Length", 0))
                if length > 60 * 1024 * 1024:
                    self._send_json(413, {"error": "데이터가 너무 큽니다(60MB 초과). 업로드 이미지를 줄이세요."})
                    return
                raw = self.rfile.read(length)
                json.loads(raw.decode("utf-8"))  # 형식 검증
                with open(os.path.join(BASE, SNAPSHOT_NAME), "wb") as f:
                    f.write(raw)
                self._send_json(200, {"ok": True, "bytes": len(raw), "file": SNAPSHOT_NAME})
            except Exception as e:
                self._send_json(500, {"error": str(e)})
            return
        if parsed.path == "/api/naver/config":
            try:
                length = int(self.headers.get("Content-Length", 0))
                data = json.loads(self.rfile.read(length).decode("utf-8"))
                cid = str(data.get("clientId", "")).strip()
                secret = str(data.get("clientSecret", "")).strip()
                mode = data.get("mode", "hub")
                if mode not in ("hub", "legacy"):
                    mode = "hub"
                if not cid or not secret:
                    self._send_json(400, {"error": "clientId와 clientSecret을 모두 입력하세요."})
                    return
                save_config({"clientId": cid, "clientSecret": secret, "mode": mode})
                self._send_json(200, {"ok": True})
            except Exception as e:
                self._send_json(500, {"error": str(e)})
            return
        self._send_json(404, {"error": "not found"})


if __name__ == "__main__":
    print("SEASIDE BREW 시장조사 시스템")
    print(f"서버 실행 중: http://localhost:{PORT}")
    if PUBLIC_MODE:
        print("*** 공유(읽기 전용) 모드 : 수집/저장 기능이 꺼져 있습니다. ***")
    print("이 창을 닫으면 프로그램이 종료됩니다.")
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
