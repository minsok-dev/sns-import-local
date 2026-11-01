# sns-import-local

밴드·Instagram **로컬 Playwright 수집** 후 서버 raw Import API로 업로드하는 도구입니다.  
서버 `ingest_crawl` / `ingest_band_warmup` 스케줄은 **그대로 유지**하고, 로컬 업로드 **게이트만** 추가합니다.

## 정책

| 구분 | 로컬 (이 프로젝트) | 서버 |
|------|-------------------|------|
| 브라우저 크롤 | Windows Playwright | 기존 스케줄 유지 (병행) |
| 이미지 | 원본 전송 | `optimizeIngestImageBuffer` → temp_smsimages |
| DB | 직접 접속 없음 | Admin API → `tbl_ingest_raw` |
| 하류 | — | `ingest_parse` → exact → OCR |
| 거부 목록 | DB 없음(서버 SSOT) | Import/`parse`가 `tbl_ingest_reject_sha` 검사. 응답 `next=already_rejected`면 OCR 미생성(raw는 유지). 부분 거부여도 묶음은 전체 업로드 |

완료·실패 후 관리자 카톡(opt-in): `SNS_ADMIN_NOTIFY=1` + `KAKAO_PC_COLLECT_ROOT` → `kakao-pc-collect notify-test`  
(서버 쿠키 403, 밴드/인스타 세션 오류, 워밍업 실패 포함. `--dry-run`/`login` 제외)

계약: [docs/phase0-contracts.md](./docs/phase0-contracts.md)  
카카오 수집과의 규칙 차이: [kakao-import-local/docs/kakao-vs-band-collect-rules.md](../kakao-import-local/docs/kakao-vs-band-collect-rules.md)

## 요구 사항

- Node 20+
- 인접 `../frontend` (crawl 어댑터·tsx 스크립트 재사용)
- Playwright Chromium (`cd ../frontend && npm run ingest:install-browser`)

## 설치

```powershell
cd F:\site_kdance\TEST_web\sns-import-local
npm install
copy .env.example .env
```

# [변경사유]: SNS 로컬 수집 — 서버 크롤 재기동 자동시작 off 권장
# frontend/.env 또는 .env.production:
#   INGEST_CRAWL_AUTO_START_ON_BOOT=false   # 기본·미설정과 동일 — 재기동 시 크롤 중지
#   SCHEDULER_AUTO_START_ON_BOOT=true       # 워밍업·parse 등 기존대로

```powershell
npm run login -- --source=14
npm run warmup
npm run crawl -- --source=14 --dry-run
npm run run -- --source=14 --limit=5
npm run upload -- --from-queue
```

실제 실행은 `../frontend` 의 `scripts/run-sns-local-*.ts` 를 호출합니다.

## 디렉터리

```
sns-import-local/
  docs/
  data/          # gitignore — 업로드 큐·이력
  .env.example
  package.json
```
