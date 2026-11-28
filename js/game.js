/*!
 * Ring Shift — 게임 엔진 (외부 라이브러리 없음)
 *
 * 규칙: 플레이어는 중심 코어 주위를 계속 돈다. 탭하면 안쪽/바깥쪽 궤도를 바꾼다.
 *       핑크 장애물을 피하면 +1, 금빛 오브를 먹으면 콤보만큼 점수.
 *       장애물 15개를 피할 때마다 레벨업 → 회전 방향이 뒤집히고 속도가 빨라진다.
 */
(function (global) {
  'use strict';

  var TAU = Math.PI * 2;
  var LOOK = Math.PI * 1.0;     // 플레이어 앞쪽으로 미리 생성해 두는 각도
  var MAX_AHEAD = Math.PI * 1.8; // 이보다 앞에는 절대 만들지 않음 (한 바퀴 돌아 겹쳐 보이는 것 방지)
  var LEVEL_EVERY = 15;         // 레벨업에 필요한 회피 수
  var MAX_COMBO = 9;
  var COLORS = {
    player: '61,245,255',   // cyan
    hazard: '255,46,136',   // pink
    orb: '255,212,71',      // gold
    violet: '124,92,255'
  };

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeOutBack(x) { var c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
  function rgba(rgb, a) { return 'rgba(' + rgb + ',' + a + ')'; }

  function RingShift(canvas, hooks) {
    hooks = hooks || {};
    var sfx = hooks.sfx || {};
    var ctx = canvas.getContext('2d');
    var reduceMotion = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var FONT = '"Pretendard Variable", Pretendard, system-ui, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

    // 화면 치수 (resize 때 갱신)
    var W = 1, H = 1, S = 1, cx = 0, cy = 0, dpr = 1;
    var R = [1, 1], pr = 1, th = 1, coreR = 1, orbR = 1;

    var stars = [];
    for (var i = 0; i < 46; i++) {
      stars.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.2 + 0.3, p: Math.random() * TAU });
    }

    var s = null;          // 게임 상태
    var last = 0;
    var clock = 0;         // 실제 경과 시간(장식 애니메이션용)

    function call(name) {
      var fn = hooks[name];
      if (typeof fn === 'function') fn.apply(null, Array.prototype.slice.call(arguments, 1));
    }
    function play(name) {
      var fn = sfx[name];
      if (typeof fn === 'function') { try { fn.apply(sfx, Array.prototype.slice.call(arguments, 1)); } catch (e) { /* 소리 오류는 무시 */ } }
    }

    function fresh(mode) {
      return {
        mode: mode, t: 0, P: 0, dir: 1, flipTheta: -Math.PI / 2, flipP: 0,
        ring: 1, rv: R[1],
        items: [], parts: [], texts: [], trail: [],
        cursor: 2.3, lastEnd: 2.3, lastRing: -1,
        score: 0, passed: 0, orbs: 0, combo: 0, bestCombo: 0, level: 1,
        shake: 0, flash: 0, flashRgb: COLORS.player, kick: 0, dyingT: 0
      };
    }

    // ---------- 치수 ----------
    function resize() {
      var rect = canvas.getBoundingClientRect();
      dpr = Math.min(global.devicePixelRatio || 1, 2);
      W = Math.max(1, rect.width);
      H = Math.max(1, rect.height);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      S = Math.min(W, H);
      cx = W / 2; cy = H / 2;
      R = [S * 0.25, S * 0.395];
      pr = S * 0.024;
      th = S * 0.032;
      coreR = S * 0.135;
      orbR = S * 0.017;
      if (s) s.rv = R[s.ring];
    }

    // ---------- 난이도 ----------
    function diff() { return Math.min(1, s.t / 100); }
    function omega() {
      if (s.mode === 'ready') return 1.1;
      return Math.min(3.9, 1.75 + 1.4 * diff() + 0.07 * (s.level - 1));
    }
    function ext(ring) { return (th * 0.5 + pr * 0.85) / R[ring]; }
    function minSwitchGap() {
      // 사람이 보고 탭하는 데 필요한 시간(초). 처음 0.55초 → 최고 난이도 0.38초
      var reaction = 0.55 - 0.17 * diff();
      return ext(0) + ext(1) + omega() * 1.1 * reaction;
    }
    // 오브와 장애물이 화면에서 겹쳐 보이지 않도록 두는 여유(빛 번짐 포함)
    function orbClear(ring) { return (orbR * 3 + th * 1.4) / R[ring] + 0.06; }

    // u(진행 각도) → 화면 각도
    function angleOf(u) { return s.flipTheta + s.dir * (u - s.flipP); }

    // ---------- 패턴 생성 (항상 피할 수 있도록 간격 보장) ----------
    // s.lastRing: -1 = 제약 없음, 0/1 = 직전 장애물 궤도, -2 = 직전이 오브(어느 궤도든 전환 여유 필요)
    function hazard(ring, hw) {
      var gap = (s.lastRing === -1 || s.lastRing === ring) ? 0.12 : minSwitchGap();
      var start = Math.max(s.cursor, s.lastEnd + gap);
      if (start + hw * 2 > s.P + MAX_AHEAD) { s.full = true; return null; }
      var item = { type: 'hazard', ring: ring, s: start, e: start + hw * 2, born: clock, done: false, fade: 1 };
      s.items.push(item);
      s.lastEnd = s.cursor = item.e;
      s.lastRing = ring;
      return item;
    }
    // 오브는 장애물이 없는 빈 구간에만 놓는다. (양쪽 궤도 모두 여유 확보)
    function placeOrb(ring) {
      var clr = Math.max(orbClear(0), orbClear(1));
      var needSwitch = s.lastRing === ring;   // 직전 장애물과 같은 궤도면 되돌아가야 함
      var lead = needSwitch ? Math.max(clr, minSwitchGap() - ext(ring)) : clr;
      var u = Math.max(s.cursor, s.lastEnd) + lead + rnd(0, 0.12);
      if (u + clr > s.P + MAX_AHEAD) { s.full = true; return; }
      s.items.push({ type: 'orb', ring: ring, u: u, born: clock, done: false, fade: 1 });
      // 오브는 선택 사항 → 플레이어가 어느 궤도에 있든 다음 장애물까지 전환 여유를 준다
      s.lastEnd = s.cursor = u + clr;
      s.lastRing = -2;
    }
    function randRing() { return Math.random() < 0.5 ? 0 : 1; }

    function pattern() {
      var d = diff();
      s.cursor += rnd(0.35, 0.95) * (1 - 0.55 * d);
      var r = Math.random();
      var ring, n, k;
      if (d > 0.12 && r < 0.12 + 0.2 * d) {
        // 지그재그
        ring = randRing();
        n = 2 + Math.floor(Math.random() * (2 + d * 2));
        for (k = 0; k < n && !s.full; k++) { hazard(ring, rnd(0.15, 0.23)); ring = 1 - ring; }
        if (!s.full && Math.random() < 0.75) placeOrb(randRing());
      } else if (d > 0.22 && r < 0.45) {
        // 긴 벽 → 끝난 뒤 오브 줄
        ring = randRing();
        hazard(ring, rnd(0.45, 0.7 + 0.3 * d));
        n = 1 + Math.floor(Math.random() * 3);
        for (k = 0; k < n && !s.full; k++) placeOrb(1 - ring);
      } else {
        // 단일 장애물 (+ 가끔 뒤쪽 빈 공간에 오브)
        ring = randRing();
        hazard(ring, rnd(0.17, 0.27 + 0.1 * d));
        var q = Math.random();
        if (s.full) return;
        if (q < 0.42) placeOrb(1 - ring);        // 그대로 있으면 먹는 오브
        else if (q < 0.78) placeOrb(ring);      // 되돌아가야 먹는 오브
      }
    }
    function generate() {
      var guard = 0;
      s.full = false;
      while (s.cursor < s.P + LOOK && !s.full && guard++ < 24) pattern();
      // 못 놓은 패턴은 버리고, 다음 프레임에 플레이어가 전진하면 이어서 생성 (간격 규칙은 lastEnd/lastRing으로 유지)
    }

    // ---------- 효과 ----------
    function posAt(angle, radius) { return { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius }; }
    function burst(x, y, rgb, count, speed, size) {
      for (var i = 0; i < count; i++) {
        var a = Math.random() * TAU, v = speed * (0.35 + Math.random());
        s.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: rnd(1.4, 2.4), rgb: rgb, size: size * rnd(0.6, 1.3) });
      }
    }
    function floatText(x, y, text, rgb) { s.texts.push({ x: x, y: y, text: text, rgb: rgb, life: 1 }); }

    // ---------- 레벨업: 방향 반전 ----------
    function levelUp() {
      s.level++;
      // 현재 아이템 각도 고정 후 제거 연출
      for (var i = 0; i < s.items.length; i++) {
        var it = s.items[i];
        if (it.type === 'hazard') it.frozen = [angleOf(it.s), angleOf(it.e)];
        else it.frozen = [angleOf(it.u)];
        if (!it.done) {
          it.done = true; it.fade = 1;
          var mid = it.type === 'hazard' ? (it.frozen[0] + it.frozen[1]) / 2 : it.frozen[0];
          var p = posAt(mid, R[it.ring]);
          burst(p.x, p.y, it.type === 'hazard' ? COLORS.hazard : COLORS.orb, 6, S * 0.25, S * 0.006);
        }
      }
      s.flipTheta = angleOf(s.P);
      s.flipP = s.P;
      s.dir *= -1;
      s.cursor = s.lastEnd = s.P + 1.5;
      s.lastRing = -1;
      s.flash = 0.55; s.flashRgb = COLORS.violet;
      s.kick = 1;
      play('level', s.level);
      call('onLevel', s.level);
    }

    function die() {
      s.mode = 'dying';
      s.dyingT = 0;
      var p = posAt(angleOf(s.P), s.rv);
      burst(p.x, p.y, COLORS.player, 34, S * 0.7, S * 0.009);
      burst(p.x, p.y, COLORS.hazard, 22, S * 0.5, S * 0.008);
      s.shake = reduceMotion ? 0 : S * 0.03;
      s.flash = 0.45; s.flashRgb = COLORS.hazard;
      play('die');
      var ua = navigator.userActivation;
      if (navigator.vibrate && (!ua || ua.hasBeenActive)) { try { navigator.vibrate(60); } catch (e) { /* noop */ } }
      call('onModeChange', 'dying');
    }

    // ---------- 업데이트 ----------
    function update(dt) {
      var playing = s.mode === 'playing';
      var timeScale = s.mode === 'dying' ? 0.35 : 1;
      var gdt = dt * timeScale;

      if (s.mode === 'playing' || s.mode === 'ready') {
        if (playing) s.t += dt;
        s.P += omega() * dt;
        s.rv += (R[s.ring] - s.rv) * (1 - Math.exp(-dt * 32));
        var pp = posAt(angleOf(s.P), s.rv);
        s.trail.push(pp);
        if (s.trail.length > 16) s.trail.shift();
      }

      if (playing) {
        generate();
        var ppos = posAt(angleOf(s.P), s.rv);
        for (var i = 0; i < s.items.length; i++) {
          var it = s.items[i];
          if (it.done) continue;
          if (it.type === 'hazard') {
            var e = ext(it.ring);
            if (s.P > it.e + e) {
              it.done = true; it.fade = 1;
              s.score += 1; s.passed += 1;
              call('onScore', s.score, s.combo, LEVEL_EVERY - (s.passed % LEVEL_EVERY));
              if (s.passed % LEVEL_EVERY === 0) { levelUp(); break; }
            } else if (s.P >= it.s - e && Math.abs(s.rv - R[it.ring]) < (th * 0.5 + pr) * 0.85) {
              die();
              break;
            }
          } else {
            var op = posAt(angleOf(it.u), R[it.ring]);
            var dx = op.x - ppos.x, dy = op.y - ppos.y;
            if (dx * dx + dy * dy < Math.pow(orbR + pr * 1.15, 2)) {
              it.done = true; it.fade = 1; it.collected = true;
              s.combo = Math.min(MAX_COMBO, s.combo + 1);
              s.bestCombo = Math.max(s.bestCombo, s.combo);
              s.orbs += 1;
              s.score += s.combo;
              s.kick = Math.max(s.kick, 0.5);
              burst(op.x, op.y, COLORS.orb, 12, S * 0.35, S * 0.007);
              floatText(op.x, op.y - S * 0.03, '+' + s.combo, COLORS.orb);
              play('orb', s.combo);
              call('onScore', s.score, s.combo, LEVEL_EVERY - (s.passed % LEVEL_EVERY));
            } else if (s.P > it.u + (orbR + pr) / R[it.ring] + 0.05) {
              it.done = true; it.fade = 1;
              if (s.combo > 0) { s.combo = 0; call('onScore', s.score, 0); }
            }
          }
        }
      }

      if (s.mode === 'dying') {
        s.dyingT += dt;
        if (s.dyingT > 0.85) {
          s.mode = 'over';
          call('onGameOver', {
            score: s.score, passed: s.passed, orbs: s.orbs, level: s.level,
            bestCombo: s.bestCombo, time: s.t
          });
          call('onModeChange', 'over');
        }
      }

      // 아이템 페이드 아웃 정리
      for (var j = s.items.length - 1; j >= 0; j--) {
        var itm = s.items[j];
        if (itm.done) {
          itm.fade -= dt * (itm.collected ? 6 : 3.2);
          if (itm.fade <= 0) s.items.splice(j, 1);
        }
      }
      // 파티클
      var drag = Math.pow(0.9, gdt * 60);
      for (var k = s.parts.length - 1; k >= 0; k--) {
        var pt = s.parts[k];
        pt.x += pt.vx * gdt; pt.y += pt.vy * gdt;
        pt.vx *= drag; pt.vy *= drag;
        pt.life -= gdt * pt.decay;
        if (pt.life <= 0) s.parts.splice(k, 1);
      }
      for (var m = s.texts.length - 1; m >= 0; m--) {
        var tx = s.texts[m];
        tx.y -= S * 0.06 * dt;
        tx.life -= dt * 1.6;
        if (tx.life <= 0) s.texts.splice(m, 1);
      }
      s.shake *= Math.pow(0.82, dt * 60);
      s.flash = Math.max(0, s.flash - dt * 1.6);
      s.kick = Math.max(0, s.kick - dt * 2.4);
    }

    // ---------- 그리기 ----------
    function glowArc(r, a1, a2, rgb, alpha, width) {
      var lo = Math.min(a1, a2), hi = Math.max(a1, a2);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy, r, lo, hi);
      ctx.strokeStyle = rgba(rgb, 0.12 * alpha); ctx.lineWidth = width * 2.6; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, r, lo, hi);
      ctx.strokeStyle = rgba(rgb, 0.35 * alpha); ctx.lineWidth = width * 1.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, r, lo, hi);
      ctx.strokeStyle = rgba(rgb, 0.95 * alpha); ctx.lineWidth = width * 0.75; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, r, lo, hi);
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 * alpha) + ')'; ctx.lineWidth = width * 0.22; ctx.stroke();
    }
    function glowDot(x, y, r, rgb, alpha) {
      if (!(r > 0.05) || !(alpha > 0)) return;
      var g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
      g.addColorStop(0, rgba(rgb, 0.55 * alpha));
      g.addColorStop(1, rgba(rgb, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r * 3, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(rgb, alpha);
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.85 * alpha) + ')';
      ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, TAU); ctx.fill();
    }

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      if (s.shake > 0.5) ctx.translate(rnd(-s.shake, s.shake), rnd(-s.shake, s.shake));

      // 별
      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        var a = 0.25 + 0.25 * Math.sin(clock * 1.3 + st.p);
        ctx.fillStyle = 'rgba(200,210,255,' + a + ')';
        ctx.fillRect(st.x * W, st.y * H, st.r, st.r);
      }

      // 궤도 트랙
      for (var r = 0; r < 2; r++) {
        var active = r === s.ring && s.mode !== 'over';
        ctx.beginPath(); ctx.arc(cx, cy, R[r], 0, TAU);
        ctx.strokeStyle = active ? 'rgba(61,245,255,0.07)' : 'rgba(140,150,255,0.035)';
        ctx.lineWidth = th * 1.6; ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, R[r], 0, TAU);
        ctx.strokeStyle = active ? 'rgba(61,245,255,0.35)' : 'rgba(150,160,255,0.16)';
        ctx.lineWidth = 1.25; ctx.stroke();
      }

      // 방향 표시 화살표(트랙 사이)
      var midR = (R[0] + R[1]) / 2;
      ctx.fillStyle = 'rgba(150,160,255,0.16)';
      for (var c = 0; c < 6; c++) {
        var ca = c / 6 * TAU + clock * 0.15 * s.dir;
        ctx.save();
        ctx.translate(cx + Math.cos(ca) * midR, cy + Math.sin(ca) * midR);
        ctx.rotate(ca + (s.dir > 0 ? Math.PI / 2 : -Math.PI / 2));
        ctx.beginPath();
        ctx.moveTo(S * 0.012, 0); ctx.lineTo(-S * 0.008, -S * 0.009); ctx.lineTo(-S * 0.008, S * 0.009);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }

      // 코어
      var kr = coreR * (1 + s.kick * 0.08 + 0.015 * Math.sin(clock * 2.2));
      var cg = ctx.createRadialGradient(cx, cy, kr * 0.1, cx, cy, kr * 1.9);
      cg.addColorStop(0, 'rgba(124,92,255,0.40)');
      cg.addColorStop(0.55, 'rgba(124,92,255,0.12)');
      cg.addColorStop(1, 'rgba(124,92,255,0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(cx, cy, kr * 1.9, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(14,14,32,0.92)';
      ctx.beginPath(); ctx.arc(cx, cy, kr, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(124,92,255,' + (0.55 + s.kick * 0.4) + ')';
      ctx.lineWidth = 2; ctx.stroke();

      // 레벨 진행 링 (코어 테두리)
      if (s.mode !== 'ready') {
        var prog = (s.passed % LEVEL_EVERY) / LEVEL_EVERY;
        ctx.beginPath();
        ctx.arc(cx, cy, kr + S * 0.012, -Math.PI / 2, -Math.PI / 2 + prog * TAU);
        ctx.strokeStyle = 'rgba(61,245,255,0.55)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.stroke();
      }

      // 코어 안 텍스트
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (s.mode === 'ready') {
        ctx.fillStyle = 'rgba(232,236,255,0.9)';
        ctx.font = '800 ' + Math.round(S * 0.05) + 'px ' + FONT;
        ctx.fillText('TAP', cx, cy);
      } else {
        var txt = String(s.score);
        var fs = S * (txt.length > 3 ? 0.075 : 0.1);
        ctx.fillStyle = '#eef1ff';
        ctx.font = '800 ' + Math.round(fs) + 'px ' + FONT;
        ctx.fillText(txt, cx, cy - (s.combo >= 2 ? S * 0.012 : 0));
        if (s.combo >= 2) {
          ctx.fillStyle = rgba(COLORS.orb, 0.95);
          ctx.font = '700 ' + Math.round(S * 0.032) + 'px ' + FONT;
          ctx.fillText('x' + s.combo + ' COMBO', cx, cy + S * 0.058);
        }
      }

      // 아이템
      ctx.globalCompositeOperation = 'lighter';
      for (var j = 0; j < s.items.length; j++) {
        var it = s.items[j];
        var age = clamp((clock - it.born) / 0.35, 0, 1);
        var grow = reduceMotion ? 1 : Math.max(0, easeOutBack(age));
        var alpha = it.done ? Math.max(0, it.fade) : Math.min(1, age * 1.5);
        if (it.type === 'hazard') {
          var a1 = it.frozen ? it.frozen[0] : angleOf(it.s);
          var a2 = it.frozen ? it.frozen[1] : angleOf(it.e);
          var mid = (a1 + a2) / 2, half = (a2 - a1) / 2 * Math.max(0.05, grow);
          glowArc(R[it.ring], mid - half, mid + half, COLORS.hazard, alpha, th * (it.done ? 1 + (1 - it.fade) * 0.6 : 1));
        } else {
          var oa = it.frozen ? it.frozen[0] : angleOf(it.u);
          var op = posAt(oa, R[it.ring]);
          var pulse = 1 + 0.12 * Math.sin(clock * 6 + it.u * 3);
          var rr = orbR * grow * pulse * (it.collected ? 1 + (1 - it.fade) * 1.5 : 1);
          glowDot(op.x, op.y, rr, COLORS.orb, alpha);
        }
      }

      // 궤적
      if (s.mode === 'playing' || s.mode === 'ready') {
        for (var t = 1; t < s.trail.length; t++) {
          var p0 = s.trail[t - 1], p1 = s.trail[t];
          var ta = t / s.trail.length;
          ctx.strokeStyle = rgba(COLORS.player, 0.45 * ta);
          ctx.lineWidth = pr * 1.6 * ta;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        }
        var pp = posAt(angleOf(s.P), s.rv);
        glowDot(pp.x, pp.y, pr, COLORS.player, 1);
      }

      // 파티클
      for (var k = 0; k < s.parts.length; k++) {
        var pt = s.parts[k];
        ctx.fillStyle = rgba(pt.rgb, Math.max(0, pt.life));
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * (0.4 + pt.life * 0.6), 0, TAU); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      // 떠오르는 텍스트
      for (var m = 0; m < s.texts.length; m++) {
        var tx = s.texts[m];
        ctx.fillStyle = rgba(tx.rgb, Math.max(0, tx.life));
        ctx.font = '800 ' + Math.round(S * 0.04) + 'px ' + FONT;
        ctx.fillText(tx.text, tx.x, tx.y);
      }
      ctx.restore();

      if (s.flash > 0 && !reduceMotion) {
        ctx.fillStyle = rgba(s.flashRgb, s.flash * 0.35);
        ctx.fillRect(0, 0, W, H);
      }
    }

    // ---------- 루프 ----------
    function frame(now) {
      global.requestAnimationFrame(frame);   // 오류가 나도 루프가 멈추지 않도록 먼저 예약
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      try {
        if (s.mode !== 'paused') {
          clock += dt;
          update(dt);
        }
        draw();
      } catch (err) {
        if (global.console) console.error('[RingShift]', err);
      }
    }

    // ---------- 공개 API ----------
    var api = {
      start: function () {
        s = fresh('playing');
        s.rv = R[1];
        last = 0;
        play('start');
        call('onScore', 0, 0, LEVEL_EVERY);
        call('onModeChange', 'playing');
      },
      shift: function () {
        if (!s || s.mode !== 'playing') return;
        s.ring = 1 - s.ring;
        play('shift', s.ring);
        var p = posAt(angleOf(s.P), s.rv);
        burst(p.x, p.y, COLORS.player, 4, S * 0.15, S * 0.004);
      },
      pause: function () {
        if (s && s.mode === 'playing') { s.mode = 'paused'; call('onModeChange', 'paused'); }
      },
      resume: function () {
        if (s && s.mode === 'paused') { s.mode = 'playing'; last = 0; call('onModeChange', 'playing'); }
      },
      mode: function () { return s ? s.mode : 'ready'; },
      resize: resize,
      /* 테스트/디버그용: 시간을 직접 진행 */
      step: function (dt) { clock += dt; update(dt); },
      debugState: function () { return s; },
      geometry: function () { return { R: R.slice(), pr: pr, th: th, ext0: ext(0), ext1: ext(1) }; }
    };

    resize();
    s = fresh('ready');
    if (global.ResizeObserver) {
      new global.ResizeObserver(function () { resize(); }).observe(canvas);
    } else {
      global.addEventListener('resize', resize);
    }
    global.requestAnimationFrame(frame);
    return api;
  }

  global.RingShift = RingShift;
})(window);
