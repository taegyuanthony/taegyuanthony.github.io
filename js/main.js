/*!
 * Ring Shift — 화면(UI)과 게임 연결
 */
(function () {
  'use strict';

  var BEST_KEY = 'ringshift:best';
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 시크릿 모드 등 */ } }
  };

  function $(sel) { return document.querySelector(sel); }

  var stage = $('#stage');
  var canvas = $('#game');
  if (!stage || !canvas) return;

  var el = {
    best: $('#best-score'),
    level: $('#hud-level'),
    pauseBtn: $('#btn-pause'),
    muteBtn: $('#btn-mute'),
    start: $('#screen-start'),
    pause: $('#screen-pause'),
    over: $('#screen-over'),
    startBtn: $('#btn-start'),
    resumeBtn: $('#btn-resume'),
    restartBtn: $('#btn-restart'),
    shareBtn: $('#btn-share'),
    finalScore: $('#final-score'),
    finalBest: $('#final-best'),
    newBest: $('#new-best'),
    statPassed: $('#stat-passed'),
    statOrbs: $('#stat-orbs'),
    statLevel: $('#stat-level'),
    statCombo: $('#stat-combo'),
    toast: $('#toast'),
    banner: $('#level-banner')
  };

  var best = parseInt(store.get(BEST_KEY, '0'), 10) || 0;
  var curLevel = 1, toFlip = 15;
  function renderHud() { el.level.textContent = 'LV ' + curLevel + ' · 반전까지 ' + toFlip; }
  var lastResult = null;
  var overShownAt = 0;
  el.best.textContent = best;

  function show(screen) {
    [el.start, el.pause, el.over].forEach(function (s) {
      var on = s === screen;
      s.classList.toggle('show', on);
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    stage.classList.toggle('is-playing', !screen);
  }

  var toastTimer = 0;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove('show'); }, 1800);
  }

  function showBanner(text) {
    el.banner.textContent = text;
    el.banner.classList.remove('show');
    void el.banner.offsetWidth; // 애니메이션 재시작
    el.banner.classList.add('show');
  }

  var game = window.RingShift(canvas, {
    sfx: window.Sfx,
    onScore: function (score, combo, left) {   // 점수는 캔버스 코어에 표시
      if (typeof left === 'number' && left !== toFlip) { toFlip = left; renderHud(); }
    },
    onLevel: function (lv) {
      curLevel = lv; renderHud();
      showBanner('LEVEL ' + lv + ' · 방향 반전!');
    },
    onModeChange: function (mode) {
      el.pauseBtn.hidden = mode !== 'playing';
    },
    onGameOver: function (r) {
      lastResult = r;
      var isNew = r.score > best;
      if (isNew) { best = r.score; store.set(BEST_KEY, String(best)); }
      el.best.textContent = best;
      el.finalScore.textContent = r.score;
      el.finalBest.textContent = best;
      el.newBest.hidden = !(isNew && r.score > 0);
      el.statPassed.textContent = r.passed;
      el.statOrbs.textContent = r.orbs;
      el.statLevel.textContent = r.level;
      el.statCombo.textContent = 'x' + r.bestCombo;
      overShownAt = performance.now();
      show(el.over);
    }
  });

  function startGame() {
    window.Sfx.unlock();
    curLevel = 1; toFlip = 15; renderHud();
    show(null);
    game.start();
  }

  function primaryAction() {
    var m = game.mode();
    if (m === 'ready') startGame();
    else if (m === 'playing') game.shift();
    else if (m === 'paused') { show(null); game.resume(); }
  }

  // 터치/클릭: 게임 영역 아무 곳이나 누르면 궤도 전환
  stage.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest('button, a')) return;
    var m = game.mode();
    if (m === 'over' || m === 'dying') return;   // 게임오버 화면은 버튼으로만 재시작
    e.preventDefault();
    window.Sfx.unlock();
    primaryAction();
  });
  stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // 키보드
  document.addEventListener('keydown', function (e) {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    var k = e.key;
    var m = game.mode();
    if (k === ' ' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'w' || k === 's' || k === 'W' || k === 'S') {
      if (e.target && e.target.tagName === 'BUTTON' && m !== 'playing') return; // 버튼 자체 동작에 맡김
      e.preventDefault();
      if (e.repeat) return;
      if (m === 'over') { if (performance.now() - overShownAt > 450) startGame(); return; }
      primaryAction();
    } else if (k === 'Enter') {
      if (e.target && e.target.tagName === 'BUTTON') return;
      if (m === 'over' && performance.now() - overShownAt > 450) startGame();
      else if (m === 'ready') startGame();
    } else if (k === 'p' || k === 'P' || k === 'Escape') {
      if (m === 'playing') { game.pause(); show(el.pause); }
      else if (m === 'paused') { show(null); game.resume(); }
    }
  });

  function blurThen(fn) { return function (e) { if (e.currentTarget.blur) e.currentTarget.blur(); fn(); }; }
  el.startBtn.addEventListener('click', blurThen(startGame));
  el.restartBtn.addEventListener('click', blurThen(startGame));
  el.resumeBtn.addEventListener('click', blurThen(function () { show(null); game.resume(); }));
  el.pauseBtn.addEventListener('click', blurThen(function () { game.pause(); show(el.pause); }));
  el.pauseBtn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });

  // 탭을 떠나면 자동 일시정지
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && game.mode() === 'playing') { game.pause(); show(el.pause); }
  });
  window.addEventListener('blur', function () {
    if (game.mode() === 'playing') { game.pause(); show(el.pause); }
  });

  // 소리 켜기/끄기
  function renderMute() {
    var m = window.Sfx.isMuted();
    el.muteBtn.setAttribute('aria-pressed', m ? 'true' : 'false');
    el.muteBtn.setAttribute('aria-label', m ? '소리 켜기' : '소리 끄기');
    el.muteBtn.classList.toggle('is-muted', m);
  }
  el.muteBtn.addEventListener('click', function () {
    window.Sfx.setMuted(!window.Sfx.isMuted());
    window.Sfx.unlock();
    renderMute();
    toast(window.Sfx.isMuted() ? '소리 끔' : '소리 켬');
  });
  renderMute();

  // 결과 공유
  function siteUrl() {
    var cfg = window.SITE_CONFIG || {};
    var u = cfg.siteUrl || '';
    if (!u || /example\.com/.test(u)) u = location.origin + location.pathname;
    return u;
  }
  el.shareBtn.addEventListener('click', function () {
    var score = lastResult ? lastResult.score : 0;
    var text = 'Ring Shift에서 ' + score + '점! 내 기록 깰 수 있어?';
    var url = siteUrl();
    if (navigator.share) {
      navigator.share({ title: 'Ring Shift', text: text, url: url }).catch(function () { /* 취소 */ });
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text + ' ' + url).then(function () { toast('링크를 복사했어요'); },
        function () { toast('복사에 실패했어요'); });
    } else {
      toast(url);
    }
  });

  show(el.start);
  el.pauseBtn.hidden = true;

  // 테스트용 핸들 (게임 조작에 영향 없음)
  window.__ringShift = game;
})();
