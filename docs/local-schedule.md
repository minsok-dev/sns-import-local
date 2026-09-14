# 로컬 스케줄 (Windows Task Scheduler)

서버 `ingest_crawl`(02·14) / `ingest_band_warmup`(08·21) 은 **유지**한다.  
로컬 PC는 부하 분산·세션 안정용으로 **추가** 실행한다.

| 권장 시각 (KST) | 작업 | 명령 |
|-----------------|------|------|
| 01:30 또는 03:30 | 밴드 로컬 수집 | `npm run run -- --platform=naver_band` |
| 13:30 또는 15:30 | 밴드·IG 로컬 | `npm run run` |
| 08:10 / 21:10 | 로컬 warmup | `npm run warmup` |

서버 크롤 창과 겹쳐도 동작상 문제는 없으나, 동일 소스 동시 크롤은 세션 잠금·중복 스킵이 늘어날 수 있다.  
가능하면 서버 배치와 **1시간 이상** 어긋나게 잡는다.

## 관리자 카톡 알림 (opt-in)

`npm run run` / `npm run warmup` 종료 후 `kakao-pc-collect notify-test` 로 요약을 보냅니다.  
**성공뿐 아니라 실패도 전송**합니다.

| 상황 | 알림 제목 |
|------|-----------|
| 정상 수집 | `[SNS수집] 성공` |
| 밴드/인스타 로그인·세션 만료 | `[SNS수집] 실패 (세션)` |
| `manifest HTTP 403` · 관리자 쿠키 만료 | `[SNS수집] 실패 (서버인증)` |
| 워밍업 세션 실패 | `[SNS워밍업] 실패 (세션)` |

```text
# sns-import-local/.env
SNS_ADMIN_NOTIFY=1
KAKAO_PC_COLLECT_ROOT=D:/site_kdance/kakao-pc-collect
# 또는 kakao-pc-collect/.env 의 KAKAO_ADMIN_NOTIFY_SEARCH 사용
KAKAO_ADMIN_NOTIFY_SEARCH=댄스인포관리자
```

`--dry-run` / `login` 에서는 전송하지 않습니다.
