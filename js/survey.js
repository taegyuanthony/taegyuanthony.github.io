/*!
 * Ring Shift — 설문 제출 (Netlify Forms)
 * JS가 켜져 있으면 페이지 이동 없이 제출하고, 꺼져 있으면 일반 폼 전송으로 동작합니다.
 */
(function () {
  'use strict';
  var form = document.getElementById('survey-form');
  var thanks = document.getElementById('survey-thanks');
  var status = document.getElementById('form-status');
  var btn = document.getElementById('survey-submit');
  if (!form) return;

  function showThanks() {
    form.hidden = true;
    thanks.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // 일반 폼 전송 후 돌아온 경우
  if (/[?&]sent=1/.test(location.search)) showThanks();

  // 참고 정보(개인 식별 불가): 최고 점수, 기기 종류
  try { document.getElementById('f-best').value = localStorage.getItem('ringshift:best') || '0'; } catch (e) { /* noop */ }
  var touch = window.matchMedia && window.matchMedia('(hover: none)').matches;
  document.getElementById('f-device').value = touch ? '모바일/태블릿' : 'PC';

  form.addEventListener('submit', function (e) {
    if (!window.fetch || !window.URLSearchParams || !window.FormData) return; // 일반 전송
    e.preventDefault();
    if (!form.reportValidity()) return;
    btn.disabled = true;
    status.textContent = '보내는 중…';
    var body = new URLSearchParams(new FormData(form)).toString();
    fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      status.textContent = '';
      showThanks();
    }).catch(function () {
      btn.disabled = false;
      status.textContent = '전송에 실패했어요. 잠시 후 다시 시도해 주세요.';
    });
  });
})();
