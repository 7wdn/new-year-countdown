/*
 * 音效引擎：烟花爆炸时的低频轰鸣声（Web Audio 合成，无外部音频文件）
 * 浏览器要求必须在用户手势后才能发声，由页面首次点击/按键时调用 init() 唤醒
 */
(function () {
  "use strict";

  function createAudioEngine() {
    return {
      ctx: null,
      enabled: false,
      volume: 0.6,
      limiter: null,

      /* 创建并恢复 AudioContext（幂等，可在任意用户手势里重复调用） */
      init: function () {
        if (!this.ctx) {
          var AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return;
          this.ctx = new AudioCtx();
          this.limiter = this.ctx.createDynamicsCompressor();
          this.limiter.threshold.value = -10;
          this.limiter.knee.value = 40;
          this.limiter.ratio.value = 12;
          this.limiter.connect(this.ctx.destination);
          this.enabled = true;
        }
        if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
      },

      /* 播放一次爆炸声：低频正弦下潜 + 低通白噪声 + 短促高频噼啪 */
      playDeepExplosion: function () {
        if (!this.enabled || !this.ctx) return;
        var ctx = this.ctx;
        var now = ctx.currentTime;

        /* 1) 低频轰鸣 */
        var boom = ctx.createOscillator();
        var boomGain = ctx.createGain();
        boom.type = "sine";
        boom.frequency.setValueAtTime(50, now);
        boom.frequency.exponentialRampToValueAtTime(20, now + 2.5);
        boomGain.gain.setValueAtTime(1.5 * this.volume, now);
        boomGain.gain.exponentialRampToValueAtTime(0.01, now + 5);
        boom.connect(boomGain);
        boomGain.connect(this.limiter);
        boom.start(now);
        boom.stop(now + 5);

        /* 2) 低通白噪声 */
        var sampleCount = 5 * ctx.sampleRate;
        var buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
        var channel = buffer.getChannelData(0);
        for (var i = 0; i < sampleCount; i++) {
          channel[i] = 2 * Math.random() - 1;
        }
        var noise = ctx.createBufferSource();
        noise.buffer = buffer;
        var lowpass = ctx.createBiquadFilter();
        lowpass.type = "lowpass";
        lowpass.frequency.setValueAtTime(150, now);
        lowpass.frequency.exponentialRampToValueAtTime(30, now + 4);
        var noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(this.volume, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 4.5);
        noise.connect(lowpass);
        lowpass.connect(noiseGain);
        noiseGain.connect(this.limiter);
        noise.start(now);

        /* 3) 短促噼啪 */
        var crack = ctx.createOscillator();
        var crackGain = ctx.createGain();
        crack.type = "triangle";
        crack.frequency.setValueAtTime(200, now);
        crack.frequency.exponentialRampToValueAtTime(50, now + 0.1);
        crackGain.gain.setValueAtTime(0.3 * this.volume, now);
        crackGain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        crack.connect(crackGain);
        crackGain.connect(this.limiter);
        crack.start(now);
        crack.stop(now + 0.1);
      }
    };
  }

  window.XC_AUDIO = {
    createAudioEngine: createAudioEngine
  };
})();
