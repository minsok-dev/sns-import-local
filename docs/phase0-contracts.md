# Phase 0 — SNS 로컬 Import 계약

<!-- [변경사유]: SNS 로컬 수집 — 서버 Playwright와 병행, raw 입구만 추가 -->

| 항목 | 내용 |
|------|------|
| 상태 | 계약 확정 |
| 입구 | `POST /api/admin/ingest/import/sns` → `tbl_ingest_raw` |
| 하류 | 기존 `ingest_parse` (30분) → exact → OCR/GPT |
| 서버 스케줄 | **변경 없음** — `ingest_crawl` / `ingest_band_warmup` 유지 |

## 1. 목표 흐름

```text
[로컬 PC] Playwright(밴드·IG) → 이미지 원본 바이트
  → multipart POST .../import/sns
[서버] optimize → temp_smsimages → insertIngestRaw (crawl_status=new)
  → ingest_parse → exact / OCR (기존과 동일)
```

서버 크롤과 **병행**한다. 로컬은 게이트(업로드)만 추가한다.

## 2. Payload (multipart field `payload`)

```json
{
  "source": "sns_local",
  "client_instance_id": "<uuid>",
  "idempotency_key": "<64 hex>",
  "platform": "naver_band" | "instagram",
  "source_idx": 14,
  "ingest_origin": "local",
  "item": {
    "external_post_id": "string",
    "post_url": "https://...",
    "title": null,
    "body_text": "캡션",
    "posted_at": "ISO-8601 | null",
    "author_external_id": "string | null",
    "image_shas": ["64hex", "..."],
    "image_failed": false,
    "image_fail_reason": null
  }
}
```

### multipart 파일

| field | 역할 |
|-------|------|
| `payload` | 위 JSON (Content-Type 붙이지 않음 — formidable 오인 방지) |
| `file_0` … `file_N` | 이미지 원본 (순서 = 캐러셀 순서). 밴드·IG 최대 10 (카카오 묶음과 통일) |

- 선최적화(Pillow/sharp) **없음** — 서버 `optimizeIngestImageBuffer` 적용
- 파일당 ingress **50MiB** (카카오와 동일)
- `image_failed=true` 이면 파일 없이 raw error 행만 생성 가능

## 3. 멱등

| 키 | 규칙 |
|----|------|
| `client_instance_id` | UUID |
| `idempotency_key` | SHA-256 hex 64자 — 권장: `sha256(source_idx \| external_post_id \| client_instance_id \| image_shas join)` |
| DB 멱등 | `source_idx + external_post_id` 이미 있으면 `next=skipped_dup` (201/200) |

동일 키 재전송 → 성공 응답 replay (raw 재INSERT 안 함).

## 4. 응답 `next`

| next | 의미 |
|------|------|
| `raw_inserted` | 신규 raw + 이미지 저장 |
| `skipped_dup` | 이미 동일 external_post_id |
| `already_rejected` | 거부 목록에 의해 OCR 미생성(raw는 저장·거부 스킵). 단건 전부 거부 또는 묶음 전원 거부 |
| `raw_image_failed` | 이미지 수집 실패로 raw error 기록 |
| `raw_image_failed` | 이미지 실패로 error raw 기록 |
| `cursor_updated` | cursor API 전용 |
| `band_gated` | 밴드 비포스터. raw만 저장, OCR 없음. 지문 거리로 비슷하다는 이유로는 더 이상 버리지 않는다. `kakao-import-local/docs/kakao-vs-band-collect-rules.md` |

parse/OCR는 **트리거하지 않음**.

## 5. Cursor API

`POST /api/admin/ingest/import/sns/cursor`

```json
{
  "source": "sns_local",
  "source_idx": 14,
  "status": "ok" | "partial" | "failed" | "skipped",
  "last_external_post_id": "waterline string | null",
  "pinned_ids": "IG only | null",
  "new_posts_count": 3,
  "error": null,
  "ingest_origin": "local"
}
```

→ 기존 `updateSourceAfterCrawl` 와 동일 컬럼 갱신.

## 6. Manifest / exists (로컬 크롤용)

| Method | Path | 역할 |
|--------|------|------|
| GET | `/api/admin/ingest/local/manifest` | due sources + auth profiles |
| POST | `/api/admin/ingest/local/raw-exists` | `{ source_idx, external_post_ids[] }` → 존재 Set |

인증: NextAuth 세션 쿠키 + Same-Origin (`Origin`/`Referer`). `super_admin`.

## 7. 밴드 golden E2E

| 단계 | 기대 |
|------|------|
| 1. 로컬 `sns-import login --source=N` | 밴드 세션 OK |
| 2. `sns-import crawl --source=N --dry-run` | 게시물·이미지 목록만 |
| 3. `sns-import run --source=N --limit=1` | `next=raw_inserted` |
| 4. Admin raw | 해당 `external_post_id` 1건, `/temp_smsimages/...` |
| 5. parse run-now 또는 30분 대기 | OCR 큐 / exact 분기 |
| 6. 동일 건 재업로드 | `next=skipped_dup` |

상세: [golden-band-e2e.md](./golden-band-e2e.md)
