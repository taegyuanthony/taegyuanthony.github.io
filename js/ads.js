/*!
 * Ring Shift — 광고 슬롯 로더
 * 설정은 js/config.js 의 SITE_CONFIG.ads 에서만 바꿉니다.
 * 이 파일은 수정할 필요가 없습니다.
 *
 * HTML 쪽 사용법:  <div class="ad-slot" data-ad-key="belowGame"></div>
 *   → SITE_CONFIG.ads.slots.belowGame 의 광고 단위가 들어갑니다.
 */
(function (global) {
  'use strict';

  var SCRIPT_BASE = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=';

  function validPub(id) { return /^ca-pub-\d{16}$/.test(id || '') && !/^ca-pub-0{16}$/.test(id); }
  function validSlot(id) { return /^\d{6,}$/.test(String(id || '')); }
  function isLocal() {
    var h = global.location.hostname;
    return global.location.protocol === 'file:' || h === '' || h === 'localhost' ||
      h === '127.0.0.1' || h === '[::1]' || /\.localhost$/.test(h);
  }

  function placeholder(el, cfg) {
    var wrap = el.closest('.ad-wrap');
    if (wrap) { wrap.classList.remove('is-live'); wrap.classList.add('is-placeholder'); }
    el.innerHTML = '';
    if (cfg.showPlaceholder === false) { el.classList.add('is-empty'); return; }
    var box = document.createElement('div');
    box.className = 'ad-placeholder';
    box.innerHTML = '<span class="ad-placeholder__title">광고 영역</span>' +
      '<span class="ad-placeholder__desc">광고 승인 후 이 자리에 광고가 표시됩니다.</span>';
    el.appendChild(box);
  }

  function loadScript(pub, onError) {
    if (document.querySelector('script[data-ring-adsense]')) return;
    var sc = document.createElement('script');
    sc.async = true;
    sc.src = SCRIPT_BASE + encodeURIComponent(pub);
    sc.crossOrigin = 'anonymous';
    sc.setAttribute('data-ring-adsense', '');
    sc.onerror = onError;
    document.head.appendChild(sc);
  }

  function init() {
    var cfg = (global.SITE_CONFIG && global.SITE_CONFIG.ads) || {};
    var slots = Array.prototype.slice.call(document.querySelectorAll('[data-ad-key]'));
    var live = cfg.enabled === true && validPub(cfg.publisherId) &&
      !(cfg.disableOnLocalhost !== false && isLocal());

    if (!live) {
      slots.forEach(function (el) { placeholder(el, cfg); });
      return;
    }

    // 스크립트 로드 (광고 차단기 등으로 실패하면 안내 영역으로 전환)
    loadScript(cfg.publisherId, function () {
      slots.forEach(function (el) { placeholder(el, cfg); });
    });

    slots.forEach(function (el) {
      var slotId = (cfg.slots || {})[el.getAttribute('data-ad-key')];
      if (!validSlot(slotId)) {
        // 단위 ID가 없으면: 자동 광고만 쓰는 경우 등 → 안내 영역 유지
        placeholder(el, cfg);
        return;
      }
      var ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.display = 'block';
      ins.setAttribute('data-ad-client', cfg.publisherId);
      ins.setAttribute('data-ad-slot', String(slotId));
      ins.setAttribute('data-ad-format', cfg.format || 'auto');
      ins.setAttribute('data-full-width-responsive', 'true');
      el.innerHTML = '';
      el.appendChild(ins);
      var wrap = el.closest('.ad-wrap');
      if (wrap) { wrap.classList.add('is-live'); wrap.classList.remove('is-placeholder'); }
      try { (global.adsbygoogle = global.adsbygoogle || []).push({}); } catch (e) { /* noop */ }
    });
  }

  global.SiteAds = { init: init, _validPub: validPub, _validSlot: validSlot };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
