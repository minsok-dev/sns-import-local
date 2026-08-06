# 밴드 golden E2E (로컬 → 서버 raw)

<!-- [변경사유]: SNS 로컬 Import — 밴드 1소스 스모크 -->

## 전제

- 스테이징(또는 로컬 Next) Admin `super_admin` 세션 쿠키
- `sns-import-local/.env` 설정 완료 (`SNS_IMPORT_ENDPOINT`, `SNS_IMPORT_SESSION_COOKIE`)
- 대상 `source_idx` = 밴드 활성 소스 1개
- **서버 `ingest_crawl` 스케줄은 그대로 둬도 됨** (병행)

## 절차

```powershell
cd F:\site_kdance\TEST_web\sns-import-local
npm install
copy .env.example .env
# 쿠키·endpoint 기입

npm run login -- --source=14
npm run crawl -- --source=14 --dry-run
npm run run -- --source=14 --limit=1
```

## 합격 기준

1. 업로드 응답 `next` ∈ `raw_inserted` | `skipped_dup`
2. Admin `/admin_w/ingest/raw` 에 해당 게시물
3. `image_urls` 가 `/temp_smsimages/{sourceIdx}_...` 형태
4. 동일 `external_post_id` 재업로드 → `skipped_dup`
5. (선택) parse 후 OCR/exact 가 서버 크롤 건과 동일 정책

## Instagram 확장 스모크

동일 CLI에 `--platform=instagram` 또는 IG `source_idx` 지정.  
캐러셀 다장 → `file_0`…`file_N`, waterline cursor API 호출 확인.
