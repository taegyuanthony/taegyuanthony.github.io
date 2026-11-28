#!/usr/bin/env node
/**
 * 사이트 주소 · AdSense 설정을 모든 파일에 한 번에 반영하는 도우미 (선택 사항)
 *
 * 사용 예:
 *   node scripts/configure.mjs --domain https://ring-shift.pages.dev
 *   node scripts/configure.mjs --pub ca-pub-1234567890123456
 *   node scripts/configure.mjs --slot 1234567890 --ads on
 *   node scripts/configure.mjs --email me@mydomain.com
 *   (여러 옵션을 한 줄에 같이 써도 됩니다)
 *
 * 바뀌는 파일:
 *   --domain : js/config.js, 모든 .html(canonical/og), robots.txt, sitemap.xml
 *   --pub    : js/config.js, 모든 .html(AdSense 확인 메타 태그), ads.txt
 *   --slot   : js/config.js
 *   --ads    : js/config.js (on = 광고 켜기, off = 끄기)
 *   --email  : js/config.js, about.html, privacy.html
 *
 * Node.js 18 이상 필요. 외부 패키지 없음.
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const p = (f) => join(root, f);
const read = (f) => readFileSync(p(f), 'utf8');
const write = (f, s) => writeFileSync(p(f), s, 'utf8');

// ---- 인자 파싱 ----
const args = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (!a.startsWith('--')) continue;
  const [k, inline] = a.slice(2).split('=');
  args[k] = inline !== undefined ? inline : argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
}
if (!Object.keys(args).length || args.help) {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]);
  process.exit(0);
}

const fail = (msg) => { console.error('❌ ' + msg); process.exit(1); };
const htmlFiles = readdirSync(root).filter((f) => f.endsWith('.html'));
let cfg = read('js/config.js');
const changed = new Set();

function getCfg(key) {
  const m = cfg.match(new RegExp(key + ":\\s*'([^']*)'"));
  return m ? m[1] : null;
}
function setCfg(key, value) {
  const re = new RegExp('(' + key + ":\\s*)'[^']*'");
  if (!re.test(cfg)) fail('js/config.js 에서 ' + key + ' 항목을 찾지 못했습니다.');
  cfg = cfg.replace(re, `$1'${value}'`);
  changed.add('js/config.js');
}
function replaceInFiles(files, from, to) {
  if (!from || from === to) return;
  for (const f of files) {
    const before = read(f);
    const after = before.split(from).join(to);
    if (after !== before) { write(f, after); changed.add(f); }
  }
}

// ---- 도메인 ----
if (args.domain) {
  let url = String(args.domain).trim().replace(/\/+$/, '');
  if (!/^https:\/\/[a-z0-9.-]+\.[a-z0-9-]{2,}$/i.test(url)) {
    fail('도메인은 https:// 로 시작하는 주소여야 합니다. 예) https://ring-shift.pages.dev');
  }
  const old = getCfg('siteUrl');
  write('js/config.js', cfg); // 중간 저장 후 일괄 치환
  replaceInFiles([...htmlFiles, 'robots.txt', 'sitemap.xml'], old + '/', url + '/');
  cfg = read('js/config.js');
  setCfg('siteUrl', url);
  console.log(`✅ 사이트 주소: ${old} → ${url}`);
}

// ---- 게시자 ID ----
if (args.pub) {
  const pub = String(args.pub).trim();
  if (!/^ca-pub-\d{16}$/.test(pub)) fail('게시자 ID 형식이 아닙니다. 예) ca-pub-1234567890123456');
  setCfg('publisherId', pub);
  const meta = `<meta name="google-adsense-account" content="${pub}">`;
  for (const f of htmlFiles) {
    if (f === '404.html') continue;
    let s = read(f);
    const before = s;
    if (/<meta name="google-adsense-account" content="[^"]*">/.test(s)) {
      s = s.replace(/<meta name="google-adsense-account" content="[^"]*">/, meta);
    } else {
      s = s.replace('<!-- ADSENSE_META -->', meta);
    }
    if (s !== before) { write(f, s); changed.add(f); }
  }
  const pubNum = pub.replace('ca-', '');
  write('ads.txt',
    '# ads.txt — Google AdSense 인증 판매자 선언\n' +
    `google.com, ${pubNum}, DIRECT, f08c47fec0942fa0\n`);
  changed.add('ads.txt');
  console.log(`✅ 게시자 ID: ${pub} (config.js, HTML 메타 태그, ads.txt)`);
}

// ---- 광고 단위 ----
if (args.slot) {
  const slot = String(args.slot).trim();
  if (!/^\d{6,}$/.test(slot)) fail('광고 단위 ID는 숫자입니다. 예) 1234567890');
  setCfg('belowGame', slot);
  console.log(`✅ 게임 아래 광고 단위: ${slot}`);
}

// ---- 광고 on/off ----
if (args.ads) {
  const on = String(args.ads).toLowerCase();
  if (!['on', 'off'].includes(on)) fail('--ads 는 on 또는 off 입니다.');
  if (!/enabled:\s*(true|false)/.test(cfg)) fail('js/config.js 에서 enabled 항목을 찾지 못했습니다.');
  cfg = cfg.replace(/enabled:\s*(true|false)/, `enabled: ${on === 'on'}`);
  changed.add('js/config.js');
  if (on === 'on' && /ca-pub-0{16}/.test(cfg)) console.warn('⚠️  게시자 ID가 아직 기본값입니다. --pub 도 함께 설정하세요.');
  console.log(`✅ 광고: ${on === 'on' ? '켜짐' : '꺼짐'}`);
}

// ---- 이메일 ----
if (args.email) {
  const email = String(args.email).trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('이메일 형식이 아닙니다.');
  const old = getCfg('contactEmail');
  setCfg('contactEmail', email);
  write('js/config.js', cfg);
  replaceInFiles(htmlFiles, old, email);
  cfg = read('js/config.js');
  console.log(`✅ 문의 이메일: ${old} → ${email}`);
}

write('js/config.js', cfg);
console.log('\n수정된 파일: ' + [...changed].join(', '));
console.log('이제 GitHub에 커밋/푸시하면 자동으로 다시 배포됩니다.');
