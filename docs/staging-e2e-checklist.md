# SNS 로컬 Import — Staging E2E 체크리스트

<!-- [변경사유]: Phase5 운영 — 서버 크롤 스케줄은 유지한 채 로컬 게이트만 검증 -->

## 공통

- [ ] 서버 `ingest_crawl` / `ingest_band_warmup` 스케줄 **그대로** (중지하지 않음)
- [ ] `SNS_IMPORT_BASE_URL` + `SNS_IMPORT_SESSION_COOKIE` (super_admin)
- [ ] Nginx `client_max_body_size` ≥ 60m (카카오와 동일)

## 밴드

- [ ] `npm run login -- --source=<band>`
- [ ] `npm run crawl -- --source=<band>` dry-run
- [ ] `npm run run -- --source=<band> --limit=1` → `raw_inserted`
- [ ] Admin raw: `/temp_smsimages/...`, title `[sns_local]` 또는 원문
- [ ] 재업로드 → `skipped_dup`
- [ ] source `last_crawl_error` 에 `origin=local` (성공 시)
- [ ] `ingest_parse` 후 OCR/exact 정상

## Instagram

- [ ] `npm run run -- --source=<ig> --platform=instagram --limit=1`
- [ ] 캐러셀 다장 file_0… 반영
- [ ] waterline cursor API 갱신 확인

## 부하·pacing

- [ ] `SNS_IMPORT_UPLOAD_SLEEP_SEC=5` 동작
- [ ] `raw_inserted` 시 extra sleep
- [ ] `data/upload-history.jsonl` 기록

## 회귀

- [ ] 서버 Admin 「슬롯 지정 즉시 실행」 기존과 동일 동작
- [ ] 서버 크롤로 수집한 raw 와 로컬 raw 가 parse 에서 동일 정책
