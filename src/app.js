/*
 * 应用入口：构建页面骨架，装配音频 / 烟花 / 倒计时 / 愿望弹幕 / 设置抽屉
 */
(function () {
  "use strict";

  var cfg = window.XC_CONFIG;
  var settingsStore = window.XC_SETTINGS;
  var settings = settingsStore.values;

  /* ---------- URL 参数（临时覆盖，不写入设置） ----------
   * ?s=秒 &m=分 &h=时 &d=天   自定义倒计时时长（从当前时间起算）
   * ?endtext=文案             自定义倒计时结束文案
   */
  var params = new URLSearchParams(window.location.search);

  function parseCountParam(raw) {
    if (typeof raw !== "string" || raw.trim() === "") return null;
    var value = parseInt(raw, 10);
    return Number.isFinite(value) && Number.isInteger(value) ? value : null;
  }

  var days = parseCountParam(params.get("d"));
  var hours = parseCountParam(params.get("h"));
  var minutes = parseCountParam(params.get("m"));
  var seconds = parseCountParam(params.get("s"));
  var urlDurationSeconds = null;
  if (days !== null || hours !== null || minutes !== null || seconds !== null) {
    urlDurationSeconds =
      (days || 0) * 86400 + (hours || 0) * 3600 + (minutes || 0) * 60 + (seconds || 0);
  }
  var endTextParam = params.get("endtext");

  /* 默认结束文案（是否带「新年快乐！」随机一次，页面生命周期内固定） */
  var autoEndText = "烟火向星辰，所愿皆成真。" + (Math.random() > 0.5 ? " 新年快乐！" : "");

  /* ---------- 解析当前生效的倒计时目标 / 结束文案 / 副标题 ---------- */
  function resolveTarget() {
    if (urlDurationSeconds !== null) return new Date(Date.now() + urlDurationSeconds * 1000);
    if (settings.countdownMode === "datetime") {
      var custom = new Date(settings.customTarget);
      if (!isNaN(custom.getTime())) return custom;
    }
    if (settings.countdownMode === "duration") {
      var total =
        (settings.durationDays || 0) * 86400 +
        (settings.durationHours || 0) * 3600 +
        (settings.durationMinutes || 0) * 60 +
        (settings.durationSeconds || 0);
      return new Date(Date.now() + total * 1000);
    }
    return cfg.getNewYearTarget();
  }

  function resolveEndText() {
    if (typeof endTextParam === "string") return endTextParam;
    if (typeof settings.endText === "string" && settings.endText.trim() !== "") {
      return settings.endText;
    }
    return autoEndText;
  }

  /* 当前目标年份（页面标题 / 大标题 / 文案里的年份随目标自动变化） */
  function getTargetYear() {
    return resolveTarget().getFullYear();
  }

  function resolveSlogan() {
    var year = String(getTargetYear());
    var text = settings.slogan;
    if (typeof text !== "string" || text.trim() === "") {
      text = cfg.SLOGANS[Math.floor(Math.random() * cfg.SLOGANS.length)];
    }
    return text.replace(/\{year\}/g, year);
  }

  /* 年份相关文案：页面标题、描述、大标题、愿望输入框占位符 */
  function applyYearLabels() {
    var year = getTargetYear();
    document.getElementById("year-title").textContent = String(year);
    document.getElementById("wish-input").placeholder = "输入你的" + year + "新年愿望...";
    document.title = "新年倒计时 - 迎接" + year;
    var desc = document.querySelector('meta[name="description"]');
    if (desc) {
      desc.setAttribute("content", "迎接" + year + "年的到来，享受炫酷的烟花特效和精准的倒计时。新年快乐！");
    }
  }

  /* ---------- 页面骨架 ---------- */
  var app = document.getElementById("app");
  app.innerHTML =
    '<div class="relative min-h-screen overflow-hidden bg-[#050505] text-white font-sans selection:bg-purple-500 selection:text-white">' +
    '  <div class="relative w-full h-full">' +
    '    <div id="canvas-container" style="width:100%;height:100%;position:absolute;inset:0"></div>' +
    "  </div>" +
    '  <div id="danmaku-layer" class="absolute inset-0 z-0 pointer-events-none overflow-hidden"></div>' +
    '  <div class="relative z-10 flex min-h-screen flex-col items-center justify-center p-4 pointer-events-none">' +
    '    <div class="text-center mb-8 md:mb-12 animate-fade-in-up">' +
    '      <h2 id="heading-sub" class="text-gray-400 tracking-[0.5em] text-sm md:text-xl mb-4 uppercase font-light">Approaching</h2>' +
    '      <h1 id="year-title" class="text-6xl md:text-9xl font-black text-transparent bg-clip-text bg-linear-to-b from-white via-purple-100 to-purple-400 drop-shadow-[0_0_25px_rgba(168,85,247,0.6)] font-mono tracking-tighter pr-1"></h1>' +
    '      <p id="slogan" class="text-gray-400 mt-6 tracking-[0.3em] text-xs md:text-sm uppercase"></p>' +
    "    </div>" +
    '    <div id="countdown-mount"></div>' +
    '    <div id="wish-form-wrap" class="mt-12 w-full max-w-lg pointer-events-auto">' +
    '      <form id="wish-form" class="relative group">' +
    '        <div class="absolute inset-0 bg-linear-to-r from-purple-600 to-blue-600 rounded-full blur opacity-20 group-hover:opacity-40 transition-opacity duration-300"></div>' +
    '        <input id="wish-input" type="text" class="w-full bg-[#0a0a0a]/80 backdrop-blur-md border border-white/10 rounded-full py-4 pl-8 pr-16 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all duration-300 shadow-lg">' +
    '        <button type="submit" class="absolute right-2 top-1/2 -translate-y-1/2 bg-linear-to-r from-purple-600 to-blue-600 p-2.5 rounded-full text-white hover:scale-105 active:scale-95 transition-transform duration-200 shadow-lg">' +
    '          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>' +
    "        </button>" +
    "      </form>" +
    "    </div>" +
    "  </div>" +
    "</div>";

  applyYearLabels();

  /* ---------- 音频 + 烟花 ---------- */
  var audio = window.XC_AUDIO.createAudioEngine();
  audio.volume = settings.volume;

  var fireworks = new window.XC_FIREWORKS.Fireworks(
    document.getElementById("canvas-container"),
    settings,
    audio
  );

  /* 浏览器要求首次发声前必须有用户手势：任意点击 / 按键 / 触摸即静默唤醒音频 */
  function unlockAudio() {
    audio.init();
  }
  window.addEventListener("pointerdown", unlockAudio);
  window.addEventListener("keydown", unlockAudio);
  window.addEventListener("touchstart", unlockAudio);

  /* ---------- 倒计时 ---------- */
  var countdownMountEl = document.getElementById("countdown-mount");
  var headingSub = document.getElementById("heading-sub");
  var countdown = null;

  /* 倒计时归零：标题变为「新年伊始」并放一轮礼花齐射（持续约 3.5 秒） */
  function handleCountdownEnd() {
    headingSub.textContent = "新年伊始";
    fireworks.triggerBurst();
    for (var i = 1; i <= 10; i++) {
      (function (delay) {
        window.setTimeout(function () {
          fireworks.triggerBurst();
        }, 350 * delay);
      })(i);
    }
  }

  /* 按当前设置挂载 / 重建倒计时（目标时间、结束文案、样式变化时调用） */
  function mountCountdown() {
    if (countdown && countdown.destroy) countdown.destroy();
    headingSub.textContent = "Approaching";
    applyYearLabels();
    applySlogan();
    countdown = window.XC_COUNTDOWN.mountCountdown(countdownMountEl, {
      target: resolveTarget(),
      endText: resolveEndText(),
      style: settings.countdownStyle,
      cardClassName: "shadow-2xl pointer-events-auto",
      onEnd: handleCountdownEnd
    });
  }
  mountCountdown();

  /* ---------- 愿望弹幕 + 输入框 ---------- */
  var wish = window.XC_WISH.initWish({
    layerEl: document.getElementById("danmaku-layer"),
    formEl: document.getElementById("wish-form"),
    inputEl: document.getElementById("wish-input"),
    texts: settings.wishTexts,
    onSubmit: function () {
      fireworks.triggerBurst();
    }
  });

  /* ---------- 可见性与文案 ---------- */
  function applyWishVisibility(show) {
    document.getElementById("wish-form-wrap").style.display = show ? "" : "none";
  }
  function applyDanmakuVisibility(show) {
    document.getElementById("danmaku-layer").style.display = show ? "" : "none";
  }
  function applySlogan() {
    document.getElementById("slogan").textContent = resolveSlogan();
  }
  applyWishVisibility(settings.showWish);
  applyDanmakuVisibility(settings.showDanmaku);
  applySlogan();

  /* ---------- 设置抽屉 ---------- */
  window.XC_SETTINGS_DIALOG.createSettingsDialog({
    settings: settings,
    save: settingsStore.save,
    onCountdownChange: mountCountdown,
    onStyleChange: function (style) {
      countdown.setStyle(style);
    },
    onShowWishChange: applyWishVisibility,
    onShowDanmakuChange: applyDanmakuVisibility,
    onSloganChange: applySlogan,
    onWishTextsChange: function (texts) {
      wish.setDefaultWishes(texts);
    },
    onSoundChange: function (enabled) {
      if (enabled) audio.init();
    },
    onVolumeChange: function (volume) {
      audio.volume = volume;
    },
    onReset: function () {
      settingsStore.reset();
      audio.volume = settings.volume;
      applyWishVisibility(settings.showWish);
      applyDanmakuVisibility(settings.showDanmaku);
      applySlogan();
      wish.setDefaultWishes(settings.wishTexts);
      mountCountdown();
    }
  });
})();
