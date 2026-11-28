/*!
 * Ring Shift — 효과음 (Web Audio API로 즉석 합성, 음원 파일 없음)
 */
(function (global) {
  'use strict';

  var MUTE_KEY = 'ringshift:muted';
  var ctx = null, master = null;
  var muted = false;
  try { muted = global.localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { /* 저장소 사용 불가 */ }

  // 펜타토닉 음계 (콤보가 오를수록 높은 음)
  var SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];

  function ensure() {
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : 0.5;
        master.connect(ctx.destination);
      } catch (e) { ctx = null; return null; }
    }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { /* noop */ } }
    return ctx;
  }

  function tone(o) {
    var c = ensure();
    if (!c || muted) return;
    var t0 = c.currentTime + (o.delay || 0);
    var dur = o.dur || 0.12;
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.freq, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.25, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, freq) {
    var c = ensure();
    if (!c || muted) return;
    var len = Math.floor(c.sampleRate * dur);
    var buf = c.createBuffer(1, len, c.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource();
    src.buffer = buf;
    var f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(freq || 1800, c.currentTime);
    f.frequency.exponentialRampToValueAtTime(120, c.currentTime + dur);
    var g = c.createGain();
    g.gain.value = vol || 0.4;
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
  }

  var Sfx = {
    /** 첫 사용자 입력 때 호출해야 모바일에서 소리가 남 */
    unlock: function () { ensure(); },
    start: function () {
      tone({ freq: 392, to: 784, dur: 0.18, type: 'triangle', vol: 0.22 });
    },
    shift: function (ring) {
      if (ring === 0) tone({ freq: 660, to: 440, dur: 0.07, type: 'sine', vol: 0.16 });
      else tone({ freq: 440, to: 660, dur: 0.07, type: 'sine', vol: 0.16 });
    },
    orb: function (combo) {
      var f = SCALE[Math.max(0, Math.min(SCALE.length - 1, (combo || 1) - 1))];
      tone({ freq: f, dur: 0.16, type: 'triangle', vol: 0.22 });
      tone({ freq: f * 2, dur: 0.1, type: 'sine', vol: 0.06, delay: 0.02 });
    },
    level: function () {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        tone({ freq: f, dur: 0.16, type: 'square', vol: 0.07, delay: i * 0.07 });
      });
    },
    die: function () {
      noise(0.45, 0.35, 2400);
      tone({ freq: 220, to: 55, dur: 0.5, type: 'sawtooth', vol: 0.14 });
    },
    isMuted: function () { return muted; },
    setMuted: function (m) {
      muted = !!m;
      try { global.localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) { /* noop */ }
      if (master && ctx) master.gain.setValueAtTime(muted ? 0 : 0.5, ctx.currentTime);
    }
  };

  global.Sfx = Sfx;
})(window);
