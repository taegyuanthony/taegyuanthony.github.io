# Ring Shift — 원 버튼 네온 궤도 게임

탭 한 번으로 **안쪽 ↔ 바깥쪽 궤도**를 바꾸며 핑크 장애물을 피하고 금빛 오브를 모으는 웹게임입니다.
설치·회원가입이 없고, 빌드 과정도 없는 **순수 정적 사이트**(HTML/CSS/JavaScript)라서
Cloudflare Pages 같은 무료 호스팅에 올리면 **내 컴퓨터를 꺼도 24시간 동작**합니다.

---

## 목차
1. [게임 소개](#1-게임-소개)
2. [파일 구조](#2-파일-구조)
3. [내 컴퓨터에서 미리 실행해 보기](#3-내-컴퓨터에서-미리-실행해-보기)
4. [GitHub에 올리기](#4-github에-올리기)
5. [Cloudflare Pages로 배포하기 (추천)](#5-cloudflare-pages로-배포하기-추천)
6. [Vercel로 배포하기 (대안)](#6-vercel로-배포하기-대안)
7. [배포 후 사이트 주소 설정](#7-배포-후-사이트-주소-설정)
8. [도메인 구매 및 연결](#8-도메인-구매-및-연결)
9. [Google AdSense 광고 연결](#9-google-adsense-광고-연결)
10. [수정 · 업데이트 방법](#10-수정--업데이트-방법)
11. [자주 생기는 문제](#11-자주-생기는-문제)

---

## 1. 게임 소개

| 항목 | 내용 |
|---|---|
| 규칙 (10초) | 점이 코어 주위를 자동으로 돈다 → **탭하면 궤도 전환** → 핑크는 피하고 금색은 먹기 |
| 조작 | 모바일: 화면 탭 / PC: 클릭, `Space`, `↑` `↓`, `W` `S` / 일시정지 `P`·`Esc` |
| 점수 | 장애물 1개 회피 = 1점, 오브 = 현재 콤보만큼(최대 x9), 오브를 놓치면 콤보 초기화 |
| 난이도 | 시간이 갈수록 속도↑·간격↓·지그재그/긴 벽 패턴 등장. 15개 회피마다 **레벨업 + 회전 방향 반전** |
| 최고 기록 | 브라우저 localStorage에 저장 (서버 없음) |
| 효과음 | Web Audio API로 즉석 합성 (음원 파일 없음), 스피커 버튼으로 끄기 |
| 공정성 | 패턴 생성기가 장애물 사이 간격을 항상 '전환 가능한 거리' 이상으로 보장 → 피할 수 없는 상황이 생기지 않음 |

---

## 2. 파일 구조

```
ring-shift/
├── index.html            메인 페이지 (게임 + 광고 영역 + 게임 방법)
├── about.html            사이트 소개 및 이용 안내
├── privacy.html          개인정보처리방침
├── 404.html              없는 주소로 들어왔을 때 보여줄 페이지
├── css/
│   └── style.css         전체 디자인 (다크 + 네온, 반응형)
├── js/
│   ├── config.js         ★ 사이트 주소·광고 설정 (여기 한 곳만 수정)
│   ├── ads.js            광고 슬롯 로더 (수정 불필요)
│   ├── audio.js          효과음
│   ├── game.js           게임 엔진 (캔버스)
│   └── main.js           화면 버튼·점수·기록 저장 연결
├── assets/
│   ├── favicon.svg       브라우저 탭 아이콘
│   ├── icon-192.png      홈 화면 아이콘
│   ├── icon-512.png      홈 화면 아이콘(큰 것)
│   └── og-image.png      카카오톡·SNS 공유 미리보기 이미지
├── scripts/
│   └── configure.mjs     주소·광고 ID를 모든 파일에 한 번에 반영하는 도우미(선택)
├── ads.txt               AdSense 인증 판매자 파일 (승인 후 내 ID 입력)
├── robots.txt            검색엔진 안내
├── sitemap.xml           검색엔진용 페이지 목록
├── manifest.webmanifest  홈 화면 추가(앱처럼 실행) 정보
├── _headers              Cloudflare Pages/Netlify 보안 헤더
├── vercel.json           Vercel 보안 헤더
├── .gitignore
└── README.md             이 문서
```

빌드 도구·서버·데이터베이스가 **없습니다.** 이 폴더 그대로가 웹사이트입니다.

---

## 3. 내 컴퓨터에서 미리 실행해 보기

가장 쉬운 방법: `index.html` 파일을 더블클릭 → 브라우저에서 바로 실행됩니다.

정식 웹서버처럼 확인하려면 (둘 중 하나):

```bash
# Python이 있는 경우 (ring-shift 폴더 안에서)
python -m http.server 8000
# → 브라우저에서 http://localhost:8000

# Node.js가 있는 경우
npx serve .
```

> 내 컴퓨터(localhost)에서는 광고가 **일부러 표시되지 않습니다.** (무효 노출 방지 — `config.js`의 `disableOnLocalhost`)

---

## 4. GitHub에 올리기

GitHub는 코드를 보관하는 곳이고, Cloudflare가 여기서 파일을 가져가 자동으로 배포합니다.

### 4-1. 계정과 저장소 만들기
1. <https://github.com> 에서 **Sign up**으로 가입합니다.
2. 오른쪽 위 **+** → **New repository**.
3. Repository name: `ring-shift` (원하는 이름 가능)
4. **Public** 또는 **Private** 아무거나 선택 (Private도 Cloudflare 배포 가능)
5. "Add a README file"은 **체크하지 않고** → **Create repository**.

### 4-2-A. 방법 A: 웹 브라우저로 업로드 (초보자 추천)
1. 방금 만든 저장소 화면에서 **uploading an existing file** 링크를 누릅니다.
2. 압축을 푼 `ring-shift` 폴더 **안의 모든 파일과 폴더**를 드래그해서 놓습니다.
   (폴더 자체가 아니라 *안의 내용물*을 끌어다 놓아야 `index.html`이 저장소 맨 위에 옵니다.)
3. 아래 **Commit changes** 클릭.
4. 저장소 첫 화면에 `index.html`, `css`, `js` … 가 바로 보이면 성공입니다.

> macOS Finder는 `.gitignore`처럼 점(.)으로 시작하는 파일을 숨깁니다. 이 파일은 없어도 사이트 동작에 영향이 없습니다.

### 4-2-B. 방법 B: Git 명령어 (Git 설치 필요)
```bash
cd ring-shift
git init
git add .
git commit -m "Ring Shift 첫 배포"
git branch -M main
git remote add origin https://github.com/내아이디/ring-shift.git
git push -u origin main
```
처음 push할 때 GitHub 로그인 창이 뜨면 로그인하세요.
(명령어가 어렵다면 [GitHub Desktop](https://desktop.github.com/) 앱으로 같은 작업을 버튼으로 할 수 있습니다.)

---

## 5. Cloudflare Pages로 배포하기 (추천)

**왜 Cloudflare Pages인가?**
- 무료 플랜에서 **대역폭·요청 수 무제한**, 월 500회 빌드, 프로젝트당 커스텀 도메인 100개
- 무료 플랜에서도 광고가 붙은 사이트(상업적 이용) 운영 가능
- HTTPS 인증서 자동 발급, 전 세계 CDN

### 단계
1. <https://dash.cloudflare.com/sign-up> 에서 무료 가입 (이메일 인증).
2. 왼쪽 메뉴 **Workers & Pages** → **Create application** → **Pages** 탭 → **Connect to Git**.
   - 화면이 바뀌어 Workers 생성 화면이 먼저 나오면, 아래쪽의 *Pages* 관련 링크(예: "Looking to deploy Pages? Get started")를 누르세요.
3. **GitHub** 선택 → GitHub 로그인 → "Cloudflare Workers and Pages" 앱 설치 화면에서
   `ring-shift` 저장소(또는 All repositories)를 허용 → **Install & Authorize**.
4. 저장소 목록에서 `ring-shift` 선택 → **Begin setup**.
5. 설정 화면:

   | 항목 | 입력값 |
   |---|---|
   | Project name | `ring-shift` → 주소가 `ring-shift.pages.dev`가 됩니다 (이미 쓰이는 이름이면 다른 이름) |
   | Production branch | `main` |
   | Framework preset | **None** |
   | Build command | **비워 두기** |
   | Build output directory | **비워 두기** (또는 `/`) |

6. **Save and Deploy** → 1분 안팎으로 완료됩니다.
7. 완료 화면에 표시되는 `https://프로젝트이름.pages.dev` 주소가 **공개 URL**입니다.
   휴대폰에서도 열어 보세요. 이제 컴퓨터를 꺼도 이 주소는 계속 작동합니다.

> 이후에는 GitHub에 파일을 올릴(push) 때마다 **자동으로 다시 배포**됩니다.

---

## 6. Vercel로 배포하기 (대안)

> ⚠️ **중요:** Vercel의 무료 **Hobby 플랜은 비상업적 개인 용도로만** 허용됩니다.
> 광고 수익을 내는 사이트는 상업적 이용에 해당하므로 Vercel을 쓰려면 **Pro(유료) 플랜**이 필요합니다.
> 광고를 붙일 계획이라면 위의 Cloudflare Pages를 쓰세요.

1. <https://vercel.com/signup> → **Continue with GitHub**로 가입.
2. 대시보드 **Add New… → Project**.
3. `ring-shift` 저장소 옆 **Import**.
4. Framework Preset: **Other**, Build Command·Output Directory는 비워 둠 (기본값).
5. **Deploy** → `https://ring-shift-xxxx.vercel.app` 형태의 주소가 생성됩니다.
6. 도메인 연결: 프로젝트 → **Settings → Domains → Add** 에서 도메인을 입력하고 안내되는 DNS 레코드를 등록.

(Netlify도 같은 방식으로 됩니다: *Add new site → Import an existing project → GitHub*, Build command 비움, Publish directory `.`
 — 무료 플랜은 월 대역폭 한도가 있어 초과 시 사이트가 일시 정지될 수 있습니다.)

---

## 7. 배포 후 사이트 주소 설정

배포로 받은 실제 주소를 사이트 파일에 알려 줘야 검색엔진·공유 미리보기·사이트맵이 올바르게 동작합니다.

### 방법 1: 도우미 스크립트 (Node.js 18+ 설치된 경우)
```bash
node scripts/configure.mjs --domain https://ring-shift.pages.dev --email 내이메일@gmail.com
```
→ `config.js`, 모든 HTML의 canonical/공유 주소, `robots.txt`, `sitemap.xml`, 문의 이메일이 한 번에 바뀝니다.

### 방법 2: 직접 수정
- `js/config.js` → `siteUrl`, `contactEmail`
- `index.html`, `about.html`, `privacy.html` → `https://example.com` 을 내 주소로
- `robots.txt`, `sitemap.xml` → `https://example.com` 을 내 주소로
- `about.html`, `privacy.html` → `contact@example.com` 을 내 이메일로

수정 후 GitHub에 다시 올리면 자동 배포됩니다. (나중에 도메인을 사면 한 번 더 실행)

---

## 8. 도메인 구매 및 연결

`ring-shift.pages.dev` 대신 `mygame.com` 같은 내 주소를 쓰고 싶을 때입니다.
**AdSense 승인을 받으려면 내 도메인이 있는 편이 훨씬 유리합니다.** (9장 참고)

### 8-1. 도메인 사기
| 구매처 | 특징 |
|---|---|
| **Cloudflare Registrar** (대시보드 → *Domain Registration → Register Domains*) | 도매가(마진 없음) 판매, 구매 즉시 Cloudflare DNS에 연결되어 **설정이 가장 쉬움**. `.com` 등 주요 도메인 지원 (`.kr`은 미지원) |
| 가비아, 후이즈 등 국내 업체 | `.kr`, `.co.kr` 구매 가능, 한국어 지원 |
| Namecheap, Porkbun 등 | 다양한 해외 도메인 |

`.com` 기준 보통 연 1~2만 원대입니다. 짧고 기억하기 쉬운 이름을 고르세요.

### 8-2-A. Cloudflare에서 산 경우 (가장 쉬움)
1. **Workers & Pages** → `ring-shift` 프로젝트 → **Custom domains** 탭 → **Set up a custom domain**.
2. `mygame.com` 입력 → **Continue** → **Activate domain**.
3. 원하면 같은 방법으로 `www.mygame.com`도 추가.
4. 몇 분 뒤 `https://mygame.com` 접속 확인 (HTTPS 인증서 자동 발급).

### 8-2-B. 다른 업체(가비아 등)에서 산 경우
**루트 도메인(`mygame.com`)을 쓰려면** 도메인의 네임서버를 Cloudflare로 옮겨야 합니다.
1. Cloudflare 대시보드 → **Add a domain(사이트 추가)** → `mygame.com` 입력 → **Free** 플랜 선택.
2. Cloudflare가 알려 주는 네임서버 2개(예: `xxx.ns.cloudflare.com`)를 복사.
3. 도메인 산 곳(예: 가비아 → My가비아 → 도메인 관리 → **네임서버 설정**)에서 기존 값을 지우고 위 2개로 교체.
4. 반영까지 수십 분~최대 24시간. Cloudflare에서 도메인 상태가 **Active**가 되면,
5. 8-2-A의 1~4번과 동일하게 Pages 프로젝트에 Custom domain 추가.

**네임서버를 옮기기 싫다면** 서브도메인(`www.mygame.com`, `game.mygame.com`)만 쓸 수 있습니다.
1. Pages 프로젝트 → Custom domains → `www.mygame.com` 추가.
2. 도메인 업체의 DNS 관리에서 레코드 추가: 타입 **CNAME**, 이름 `www`, 값 `ring-shift.pages.dev`.

### 8-3. 연결 후 할 일
```bash
node scripts/configure.mjs --domain https://mygame.com
```
GitHub에 다시 올리면 끝. HTTPS는 Cloudflare가 자동으로 갱신합니다.

---

## 9. Google AdSense 광고 연결

> 실제 광고 수익은 **Google의 사이트 승인과 정책 준수**가 있어야 발생합니다.
> 승인 전에는 광고 자리에 "광고 영역 — 광고 승인 후 이 자리에 광고가 표시됩니다"라는 안내만 보입니다.

### 9-1. 신청 전 준비
- **내 도메인 연결 권장** — AdSense에는 루트 도메인(예: `mygame.com`)을 등록합니다.
  `*.pages.dev` 같은 플랫폼 하위 주소는 등록이나 승인이 잘 되지 않을 수 있습니다.
- 사이트가 공개 상태로 잘 열리고, `about.html`(소개), `privacy.html`(개인정보처리방침)이 있어야 합니다 → 이미 포함.
- 7장의 주소 설정을 마쳐 두세요.

### 9-2. 신청 및 사이트 연결
1. <https://adsense.google.com> → Google 계정으로 가입 → 사이트 주소에 `mygame.com` 입력.
2. **계정 → 설정 → 계정 정보**에서 **게시자 ID**(`ca-pub-` + 숫자 16자리) 확인.
3. 프로젝트 폴더에서 실행:
   ```bash
   node scripts/configure.mjs --pub ca-pub-1234567890123456
   ```
   → 모든 페이지 `<head>`에 `<meta name="google-adsense-account" ...>` 확인 태그가 들어가고,
     `ads.txt`에 `google.com, pub-…, DIRECT, f08c47fec0942fa0` 줄이 써집니다.
   (Node가 없으면: 각 HTML의 `<!-- ADSENSE_META -->`를 메타 태그로 바꾸고, `ads.txt`의 마지막 줄 앞 `#`을 지운 뒤 숫자를 내 ID로 바꾸세요.)
4. GitHub에 올려 배포 → 브라우저에서 `https://mygame.com/ads.txt` 가 열리는지 확인.
5. AdSense 사이트 화면에서 확인 방법 **메타 태그**(또는 ads.txt 스니펫) 선택 → **확인** → **검토 요청**.
6. 검토는 며칠~몇 주 걸릴 수 있습니다. 결과는 이메일로 옵니다.

### 9-3. 승인 후 광고 켜기
1. AdSense → **광고 → 광고 단위별 → 디스플레이 광고** → 이름 입력, *반응형* 선택 → **만들기**.
2. 나온 코드에서 `data-ad-slot="1234567890"` 의 숫자를 복사.
3. 실행:
   ```bash
   node scripts/configure.mjs --slot 1234567890 --ads on
   ```
   또는 `js/config.js`에서 직접:
   ```js
   ads: {
     enabled: true,
     publisherId: 'ca-pub-1234567890123456',
     slots: { belowGame: '1234567890' },
     ...
   }
   ```
4. GitHub에 올리면 게임 아래 광고 영역에 실제 광고가 나옵니다. (처음엔 몇 시간 동안 빈칸일 수 있음)
5. **자동 광고는 꺼 두는 것을 권장**합니다 — AdSense → 광고 → 사이트별 → 연필 아이콘 → *자동 광고* 끔.
   자동 광고가 켜지면 Google이 게임 화면 근처에 광고를 넣어 플레이를 방해할 수 있습니다.

### 9-4. 정책상 꼭 지킬 것
- 본인이 광고를 클릭하거나 지인에게 클릭을 부탁하지 마세요. (계정 정지 사유)
- "광고를 눌러 주세요" 같은 문구, 광고를 버튼처럼 보이게 하는 디자인 금지.
- 광고를 게임 조작 영역 바로 옆에 두지 마세요. 이 프로젝트는 게임과 광고 사이에 충분한 간격을 두었습니다.
- 유럽(EEA)·영국 방문자에게 광고를 보여 주려면 Google이 인증한 동의 관리(CMP)가 필요합니다.
  AdSense → **개인정보 보호 및 메시지**에서 Google 제공 동의 메시지를 켤 수 있습니다.
- 개인정보처리방침의 광고·쿠키 항목은 이미 작성되어 있습니다. 운영 방식이 달라지면 내용을 맞춰 수정하세요.
  (작성된 방침은 일반적인 예시이며 법률 자문이 아닙니다.)

### 광고 설정 한눈에 보기 (`js/config.js`)
| 설정 | 의미 |
|---|---|
| `enabled` | `true`면 AdSense 스크립트를 불러옴 |
| `publisherId` | 게시자 ID |
| `slots.belowGame` | 게임 아래 광고 단위 ID |
| `format` | `'auto'`(반응형, 권장) 또는 `'horizontal'` |
| `showPlaceholder` | 광고가 없을 때 안내 문구 표시 여부 (`false`면 빈 공간) |
| `disableOnLocalhost` | 내 컴퓨터에서 테스트할 때 광고 끄기 |

광고 차단기가 켜진 방문자에게는 자동으로 안내 영역이 표시되고 게임은 정상 동작합니다.

---

## 10. 수정 · 업데이트 방법
1. 파일을 수정합니다. (예: `css/style.css`의 색상 `--cyan`, `--pink` 변경)
2. GitHub에 다시 올립니다.
   - 웹: 저장소 → **Add file → Upload files** → 바뀐 파일 드래그 → Commit
   - 명령어: `git add . && git commit -m "수정" && git push`
3. Cloudflare가 자동으로 재배포합니다. (Workers & Pages → 프로젝트 → Deployments에서 진행 확인)

게임 난이도 조절은 `js/game.js` 위쪽 값으로 할 수 있습니다:
- `LEVEL_EVERY` — 레벨업(방향 반전)에 필요한 회피 수 (기본 15)
- `omega()` 함수 — 회전 속도 (기본 1.75 → 최대 3.9)
- `minSwitchGap()`의 `reaction` — 장애물 사이 최소 반응 시간

---

## 11. 자주 생기는 문제

| 증상 | 해결 |
|---|---|
| 배포 주소에 404가 뜸 | GitHub 저장소 맨 위에 `index.html`이 있는지 확인 (폴더 안에 한 번 더 들어가 있으면 안 됨). 또는 Cloudflare의 Build output directory를 그 폴더명으로 지정 |
| 수정했는데 반영이 안 됨 | Cloudflare Deployments에서 배포가 끝났는지 확인 후, 브라우저에서 강력 새로고침(Ctrl+Shift+R / 모바일은 탭 닫고 다시 열기) |
| 광고가 안 보임 | `enabled: true`인지, 슬롯 ID가 맞는지, 승인 완료인지, 광고 차단기가 꺼져 있는지 확인. 승인 직후엔 몇 시간 빈칸일 수 있음 |
| `ads.txt` 상태가 '찾을 수 없음' | `https://내도메인/ads.txt`가 브라우저에서 열리는지 확인 → AdSense 사이트 화면에서 *업데이트 확인* 클릭. 반영에 며칠 걸릴 수 있음 |
| 도메인 연결이 '확인 중'에서 멈춤 | 네임서버 변경은 최대 24시간 소요. 업체 DNS에 남아 있는 예전 A/CNAME 레코드가 충돌하지 않는지 확인 |
| 모바일에서 소리가 안 남 | 무음 모드 해제, 화면을 한 번 탭한 뒤부터 재생됨 (브라우저 정책) |
| 최고 기록이 사라짐 | 브라우저 데이터 삭제·시크릿 모드에서는 저장되지 않음 (서버 저장 없음) |

---

### 라이선스 / 크레딧
- 코드·그래픽: 이 프로젝트용으로 새로 작성 (외부 이미지·음원 없음)
- 글꼴: [Pretendard](https://github.com/orioncactus/pretendard) (SIL Open Font License, jsDelivr CDN) — 불러오지 못하면 기기 기본 글꼴 사용
