/*!
 * ============================================================
 *  사이트 · 광고 설정 — 이 파일 한 곳에서 관리합니다.
 * ============================================================
 *  광고 승인 전: ads.enabled 를 false 로 두세요. (안내 문구가 표시됨)
 *  광고 승인 후: publisherId, slots 값을 넣고 enabled 를 true 로.
 *
 *  ※ 직접 고치는 대신 아래 명령으로 한 번에 바꿀 수도 있습니다.
 *    node scripts/configure.mjs --pub ca-pub-1234567890123456 --slot 1234567890 --ads on
 *    (ads.txt, 각 HTML의 AdSense 확인 메타 태그까지 함께 수정됩니다)
 */
window.SITE_CONFIG = {
  siteName: 'Ring Shift',
  // 배포 후 실제 주소로 바꾸세요. 예) https://ring-shift.pages.dev 또는 https://내도메인.com
  siteUrl: 'https://taegyuanthony.github.io',
  contactEmail: 'contact@example.com',

  // 설문 응답을 받는 곳 (Netlify Forms). 사이트를 어디에 올리든 이 주소로 보내면
  // Netlify 계정의 Forms 목록과 알림 이메일로 들어옵니다.
  surveyEndpoint: 'https://ring-shift.netlify.app/',

  ads: {
    // true 로 바꾸면 AdSense 스크립트를 불러옵니다.
    enabled: false,

    // AdSense 게시자 ID (AdSense > 계정 > 계정 정보). 형식: ca-pub- + 숫자 16자리
    publisherId: 'ca-pub-0000000000000000',

    // 광고 단위 ID (AdSense > 광고 > 광고 단위별 > 디스플레이 광고 생성 후 data-ad-slot 값)
    slots: {
      belowGame: ''
    },

    // 'auto' 권장 (반응형). 'horizontal' 로 바꾸면 가로형 배너 위주.
    format: 'auto',

    // ※ 자동 광고(Google이 위치를 정하는 광고)는 이 파일이 아니라
    //   AdSense 대시보드 > 광고 > 사이트별 설정에서 켜고 끕니다.
    //   게임 화면을 가리지 않도록 '꺼짐'을 권장합니다. (README 참고)

    // 광고가 없을 때 '광고 영역' 안내 문구를 보여줄지 여부 (false 면 빈 공간)
    showPlaceholder: true,

    // 내 컴퓨터(localhost)에서 테스트할 때는 광고를 불러오지 않습니다. (무효 노출 방지)
    disableOnLocalhost: true
  }
};
