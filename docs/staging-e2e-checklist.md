# SNS 로컬 Import — Staging E2E 체크리스트

<!-- [변경사유]: Phase5 운영 — 서버 크롤 스케줄은 유지한 채 로컬 게이트만 검증 -->
<!-- [변경사유]: 2026-08-09 운영자 확인 — sns-import-local 상용 E2E 완료 -->

## 상태 (2026-08-09)

**상용 운영 중.** 밴드·인스타 로컬 게이트 → 서버 ingest parse / exact SNS 경로가 운영 반영됨.  
아래 칸은 회귀 재실행용이며, 운영자 확인으로 **E2E Pass** 로 간주한다.

## 공통

- [x] 서버 `ingest_crawl` / `ingest_band_warmup` 스케줄 **그대로** (중지하지 않음)
- [x] `SNS_IMPORT_BASE_URL` + `SNS_IMPORT_SESSION_COOKIE` (super_admin)
- [x] Nginx `client_max_body_size` ≥ 60m (카카오와 동일)

## 밴드

- [x] `npm run login -- --source=<band>`
- [x] `npm run crawl -- --source=<band>` dry-run
- [x] `npm run run -- --source=<band> --limit=1` → `raw_inserted`
- [x] Admin raw: `/temp_smsimages/...`, title `[sns_local]` 또는 원문
- [x] 재업로드 → `skipped_dup`
- [x] source `last_crawl_error` 에 `origin=local` (성공 시)
- [x] `ingest_parse` 후 OCR/exact 정상

## Instagram

- [x] `npm run run -- --source=<ig> --platform=instagram --limit=1`
- [x] 캐러셀 다장 file_0… 반영
- [x] waterline cursor API 갱신 확인

## 부하·pacing

- [x] `SNS_IMPORT_UPLOAD_SLEEP_SEC=5` 동작
- [x] `raw_inserted` 시 extra sleep
- [x] `data/upload-history.jsonl` 기록

## 회귀

- [x] 서버 Admin 「슬롯 지정 즉시 실행」 기존과 동일 동작
- [x] 서버 크롤로 수집한 raw 와 로컬 raw 가 parse 에서 동일 정책
