#!/usr/bin/env node
/**
 * sns-import-local CLI — frontend scripts/run-sns-local-*.ts 호출
 * [변경사유]: kakao-import-local 과 대칭. 어댑터는 frontend 단일 코드베이스
 * [변경사유]: npm/PowerShell 에서 --source 유실 방지 — env 로도 전달
 */
const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const root = path.resolve(__dirname, '..');
const frontendRoot = path.resolve(root, '../frontend');
const cmd = process.argv[2] || 'run';
const passthrough = process.argv.slice(3);

if (!fs.existsSync(frontendRoot)) {
  console.error('frontend 경로 없음:', frontendRoot);
  process.exit(1);
}

const env = {
  ...process.env,
  SNS_IMPORT_LOCAL_ROOT: root,
};

// [변경사유]: login=Chrome headed / crawl=Chromium headless 세션 불일치 방지
if (!env.INGEST_PLAYWRIGHT_CHANNEL) {
  env.INGEST_PLAYWRIGHT_CHANNEL = 'chrome';
}
if (!env.INGEST_PREFER_STORAGE_STATE) {
  env.INGEST_PREFER_STORAGE_STATE = '1';
}

const dotenvPath = path.join(root, '.env');
if (fs.existsSync(dotenvPath)) {
  // 간단 .env 로드 (키=값)
  const text = fs.readFileSync(dotenvPath, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i < 1) continue;
    const k = t.slice(0, i).trim();
    let v = t.slice(i + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    if (env[k] == null || env[k] === '') env[k] = v;
  }
}

/** --source=14 | --source 14 | --profile=3 파싱 → env 주입 */
function applyFlagEnv(args) {
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('--source=')) {
      const v = a.slice('--source='.length).trim();
      if (v) {
        env.SNS_IMPORT_SOURCE_IDX = v;
        env.INGEST_SOURCE_IDX = v;
      }
    } else if (a === '--source' && args[i + 1] && !args[i + 1].startsWith('-')) {
      const v = String(args[++i]).trim();
      env.SNS_IMPORT_SOURCE_IDX = v;
      env.INGEST_SOURCE_IDX = v;
    } else if (a.startsWith('--profile=')) {
      const v = a.slice('--profile='.length).trim();
      if (v) env.INGEST_AUTH_PROFILE_IDX = v;
    } else if (a === '--profile' && args[i + 1] && !args[i + 1].startsWith('-')) {
      env.INGEST_AUTH_PROFILE_IDX = String(args[++i]).trim();
    } else if (a.startsWith('--platform=')) {
      env.SNS_IMPORT_PLATFORM = a.slice('--platform='.length).trim();
    } else if (a.startsWith('--limit=')) {
      env.SNS_IMPORT_LIMIT = a.slice('--limit='.length).trim();
    }
  }
}

applyFlagEnv(passthrough);

// [변경사유]: PowerShell+npm 이 `-- --source=` 를 삼키는 경우 — npm_config_* / .env 폴백
if (!env.SNS_IMPORT_SOURCE_IDX && process.env.npm_config_source) {
  env.SNS_IMPORT_SOURCE_IDX = String(process.env.npm_config_source);
  env.INGEST_SOURCE_IDX = env.SNS_IMPORT_SOURCE_IDX;
}
if (!env.INGEST_AUTH_PROFILE_IDX && process.env.npm_config_profile) {
  env.INGEST_AUTH_PROFILE_IDX = String(process.env.npm_config_profile);
}

console.log('[sns-import] argv', process.argv);
console.log('[sns-import] resolved', {
  cmd,
  passthrough,
  sourceIdx: env.SNS_IMPORT_SOURCE_IDX || env.INGEST_SOURCE_IDX || null,
  profileIdx: env.INGEST_AUTH_PROFILE_IDX || null,
});

const tsxCli = path.join(frontendRoot, 'node_modules/tsx/dist/cli.mjs');
if (!fs.existsSync(tsxCli)) {
  console.error('frontend 에 tsx 가 없습니다. cd ../frontend && npm install');
  process.exit(1);
}

function runFrontendScript(scriptRel, extraArgs = []) {
  const script = path.join(frontendRoot, scriptRel);
  const forward = [...extraArgs, ...passthrough];
  console.log('[sns-import] spawn', {
    cmd,
    forward,
    sourceIdx: env.SNS_IMPORT_SOURCE_IDX || env.INGEST_SOURCE_IDX || null,
    profileIdx: env.INGEST_AUTH_PROFILE_IDX || null,
  });
  const r = spawnSync(process.execPath, [tsxCli, script, ...forward], {
    stdio: 'inherit',
    env,
    cwd: frontendRoot,
  });
  process.exit(r.status ?? 1);
}

switch (cmd) {
  case 'login':
    if (!env.SNS_IMPORT_SOURCE_IDX && !env.INGEST_SOURCE_IDX && !env.INGEST_AUTH_PROFILE_IDX) {
      console.error(
        'login 에는 --source=N 또는 --profile=N 이 필요합니다.\n' +
          '예: npm run login -- --source=12\n' +
          '    npm run login -- --profile=3'
      );
      process.exit(1);
    }
    runFrontendScript('scripts/run-sns-local-crawl.ts', ['--login', '--headed']);
    break;
  case 'warmup':
    runFrontendScript('scripts/run-sns-local-warmup.ts', []);
    break;
  case 'crawl':
    runFrontendScript('scripts/run-sns-local-crawl.ts', ['--dry-run']);
    break;
  case 'run':
    runFrontendScript('scripts/run-sns-local-crawl.ts', []);
    break;
  case 'upload':
    console.log(
      'upload: 수집과 업로드는 run 에 통합되어 있습니다. npm run run -- --source=N'
    );
    console.log('실패 재시도는 data/upload-history.jsonl 을 참고하세요.');
    process.exit(0);
    break;
  default:
    console.error(
      'Usage: sns-import <login|warmup|crawl|run|upload> [--source=N] [--platform=naver_band|instagram]'
    );
    process.exit(1);
}
