# vSphere VM Explorer (Next.js)

`Next.js + Tailwind CSS + Framer Motion` 기반의 B2C 스타일 VM 조회 화면입니다.

## 주요 기능
- 좌측 사이드 네비게이션
- VM 목록 조회 (`list_vms`)
- VM 상세 조회 (`get_vm_details`)
- 검색, 새로고침, Host 지정 조회
- 모바일/데스크톱 반응형 레이아웃

## 아키텍처
- 브라우저: `Next.js UI`
- Next 서버 라우트: `/api/vms`, `/api/vms/:id` (프록시)
- 백엔드 API: `vsphere_mcp_server.dashboard` (FastAPI)
- 데이터 소스: vSphere MCP 도구 함수

## 로컬 실행
1. 백엔드 API 실행
```bash
python -m vsphere_mcp_server.dashboard
```

2. 프론트 실행
```bash
npm install
npm run dev
```

3. 접속
- `http://localhost:3000`

기본 백엔드 URL은 `http://localhost:8081`입니다. 변경하려면 `VSPHERE_API_URL` 환경변수를 설정하세요.

## Docker 실행
루트에서 아래를 실행하면 웹 + API + MCP 서버가 함께 올라옵니다.

```bash
docker compose up -d --build vsphere-mcp-server vsphere-dashboard-api vsphere-dashboard-web
```
