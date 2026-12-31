/*
 * 设置抽屉：右上角「设置」按钮打开，右侧半透明抽屉分类管理全部配置
 *  - 倒计时：目标（默认 / 自定义时间 / 相对时长）、样式、结束文案
 *  - 内容：愿望输入框 / 弹幕开关、副标题文案、内置愿望列表
 *  - 烟花：粒子与物理参数滑块
 *  - 音效：开关与音量
 *  - 底部：重置设置 / 完成
 * 所有改动即时生效并持久化（由调用方通过回调处理）
 */
(function () {
  "use strict";

  var SLIDER_DEFS = {
    fireworks: [
      { key: "particleCount", label: "粒子数量", min: 1000, max: 30000, step: 100 },
      { key: "particleSize", label: "粒子大小", min: 0.1, max: 2, step: 0.01 },
      { key: "fadeSpeed", label: "淡出速度", min: 0.001, max: 0.02, step: 0.00001 },
      { key: "explosionForce", label: "爆炸力度", min: 0.5, max: 5, step: 0.0005 },
      { key: "hoverDuration", label: "悬停时长", min: 0, max: 5, step: 0.1 },
      { key: "gravity", label: "重力", min: 0, max: 0.02, step: 0.00005 }
    ],
    audio: [{ key: "volume", label: "音量", min: 0, max: 1, step: 0.01 }]
  };

  function sliderMarkup(def) {
    return (
      '<div class="xc-slider-field">' +
      '<div class="xc-slider-head"><label for="xc-set-' + def.key + '">' + def.label + '</label>' +
      '<span id="xc-val-' + def.key + '"></span></div>' +
      '<input id="xc-set-' + def.key + '" type="range" data-setting="' + def.key + '"' +
      ' min="' + def.min + '" max="' + def.max + '" step="' + def.step + '">' +
      "</div>"
    );
  }

  function formatNumber(value) {
    return String(Math.round(Number(value) * 1e5) / 1e5);
  }

  function createSettingsDialog(opts) {
    var settings = opts.settings;

    /* ---------- 右上角「设置」按钮 ---------- */
    var fab = document.createElement("button");
    fab.type = "button";
    fab.className = "xc-settings-fab";
    fab.setAttribute("aria-label", "打开设置");
    fab.innerHTML =
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="3"></circle>' +
      '<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>' +
      "</svg><span>设置</span>";
    document.body.appendChild(fab);

    /* 隐藏模式下的右上角隐形感应区（桌面悬停 / 触屏点击显示按钮） */
    var fabHotspot = document.createElement("div");
    fabHotspot.className = "xc-settings-fab-hotspot";
    document.body.appendChild(fabHotspot);

    /* ---------- 抽屉 DOM ---------- */
    var root = document.createElement("div");
    root.className = "xc-settings-root";
    root.hidden = true;

    var fireworksSliders = SLIDER_DEFS.fireworks.map(sliderMarkup).join("");
    var audioSliders = SLIDER_DEFS.audio.map(sliderMarkup).join("");

    root.innerHTML =
      '<div class="xc-settings-backdrop" data-action="close"></div>' +
      '<aside class="xc-settings-drawer" role="dialog" aria-modal="true" aria-labelledby="xc-settings-title">' +
      '  <header class="xc-settings-header">' +
      '    <h2 id="xc-settings-title">设置</h2>' +
      '    <button type="button" class="xc-settings-close" data-action="close" aria-label="关闭设置">×</button>' +
      "  </header>" +
      '  <div class="xc-settings-body">' +
      '    <section class="xc-section">' +
      "      <h3>倒计时</h3>" +
      '      <div class="xc-field">' +
      '        <label for="xc-countdown-mode">倒计时目标</label>' +
      '        <select id="xc-countdown-mode">' +
      '          <option value="default">自动（下一个新年）</option>' +
      '          <option value="datetime">自定义时间</option>' +
      '          <option value="duration">相对时长</option>' +
      "        </select>" +
      "      </div>" +
      '      <div class="xc-field" id="xc-field-datetime">' +
      '        <label for="xc-custom-target">目标时间</label>' +
      '        <input id="xc-custom-target" type="datetime-local">' +
      "      </div>" +
      '      <div class="xc-field" id="xc-field-duration">' +
      "        <label>倒计时时长（从当前时间起算）</label>" +
      '        <div class="xc-duration-row">' +
      '          <label class="xc-duration-cell"><input id="xc-duration-days" type="number" min="0" step="1" inputmode="numeric"><span>天</span></label>' +
      '          <label class="xc-duration-cell"><input id="xc-duration-hours" type="number" min="0" max="23" step="1" inputmode="numeric"><span>时</span></label>' +
      '          <label class="xc-duration-cell"><input id="xc-duration-minutes" type="number" min="0" max="59" step="1" inputmode="numeric"><span>分</span></label>' +
      '          <label class="xc-duration-cell"><input id="xc-duration-seconds" type="number" min="0" max="59" step="1" inputmode="numeric"><span>秒</span></label>' +
      "        </div>" +
      "      </div>" +
      '      <div class="xc-field">' +
      '        <label for="xc-countdown-style">倒计时样式</label>' +
      '        <select id="xc-countdown-style">' +
      '          <option value="random">随机</option>' +
      '          <option value="card">玻璃卡片</option>' +
      '          <option value="flip">翻页时钟</option>' +
      "        </select>" +
      "      </div>" +
      '      <div class="xc-field">' +
      '        <label for="xc-end-text">结束文案</label>' +
      '        <input id="xc-end-text" type="text" placeholder="留空使用默认文案">' +
      "      </div>" +
      "    </section>" +
      '    <section class="xc-section">' +
      "      <h3>内容</h3>" +
      '      <div class="xc-field xc-field-row">' +
      '        <label for="xc-show-settings-btn">显示设置按钮</label>' +
      '        <input id="xc-show-settings-btn" type="checkbox" class="xc-switch">' +
      "      </div>" +
      '      <div class="xc-field xc-field-row">' +
      '        <label for="xc-show-wish">显示愿望输入框</label>' +
      '        <input id="xc-show-wish" type="checkbox" class="xc-switch">' +
      "      </div>" +
      '      <div class="xc-field xc-field-row">' +
      '        <label for="xc-show-danmaku">显示愿望弹幕</label>' +
      '        <input id="xc-show-danmaku" type="checkbox" class="xc-switch">' +
      "      </div>" +
      '      <div class="xc-field">' +
      '        <label for="xc-slogan">副标题文案</label>' +
      '        <input id="xc-slogan" type="text" placeholder="留空则随机显示内置文案">' +
      "      </div>" +
      '      <div class="xc-field">' +
      "        <label>内置愿望弹幕</label>" +
      '        <ul class="xc-wish-list" id="xc-wish-list"></ul>' +
      '        <div class="xc-wish-add">' +
      '          <input id="xc-wish-new" type="text" placeholder="输入新的愿望文案">' +
      '          <button type="button" id="xc-wish-add-btn">添加</button>' +
      "        </div>" +
      "      </div>" +
      "    </section>" +
      '    <section class="xc-section">' +
      "      <h3>烟花</h3>" +
      fireworksSliders +
      "    </section>" +
      '    <section class="xc-section">' +
      "      <h3>音效</h3>" +
      '      <div class="xc-field xc-field-row">' +
      '        <label for="xc-sound-enabled">音效开关</label>' +
      '        <input id="xc-sound-enabled" type="checkbox" class="xc-switch">' +
      "      </div>" +
      audioSliders +
      "    </section>" +
      "  </div>" +
      '  <footer class="xc-settings-footer">' +
      '    <button type="button" class="xc-btn xc-btn-reset" id="xc-reset-btn">重置设置</button>' +
      '    <button type="button" class="xc-btn xc-btn-primary" data-action="close">完成</button>' +
      "  </footer>" +
      "</aside>";
    document.body.appendChild(root);

    /* ---------- 节点引用 ---------- */
    function $(id) {
      return root.querySelector("#" + id);
    }
    var modeSelect = $("xc-countdown-mode");
    var fieldDatetime = $("xc-field-datetime");
    var customTargetInput = $("xc-custom-target");
    var fieldDuration = $("xc-field-duration");
    var durationInputs = {
      days: $("xc-duration-days"),
      hours: $("xc-duration-hours"),
      minutes: $("xc-duration-minutes"),
      seconds: $("xc-duration-seconds")
    };
    var styleSelect = $("xc-countdown-style");
    var endTextInput = $("xc-end-text");
    var showSettingsButtonInput = $("xc-show-settings-btn");
    var showWishInput = $("xc-show-wish");
    var showDanmakuInput = $("xc-show-danmaku");
    var sloganInput = $("xc-slogan");
    var wishListEl = $("xc-wish-list");
    var wishNewInput = $("xc-wish-new");
    var wishAddBtn = $("xc-wish-add-btn");
    var soundInput = $("xc-sound-enabled");
    var resetBtn = $("xc-reset-btn");
    var sliders = Array.prototype.slice.call(root.querySelectorAll('input[type="range"][data-setting]'));

    /* ---------- 内置愿望列表 ---------- */
    function renderWishList() {
      wishListEl.innerHTML = "";
      var texts = settings.wishTexts || [];
      if (!texts.length) {
        var empty = document.createElement("li");
        empty.className = "xc-wish-empty";
        empty.textContent = "暂无内置愿望";
        wishListEl.appendChild(empty);
        return;
      }
      texts.forEach(function (text, index) {
        var li = document.createElement("li");
        li.className = "xc-wish-item";
        var span = document.createElement("span");
        span.textContent = text;
        var del = document.createElement("button");
        del.type = "button";
        del.className = "xc-wish-del";
        del.setAttribute("aria-label", "删除愿望：" + text);
        del.textContent = "×";
        del.addEventListener("click", function () {
          var next = settings.wishTexts.slice();
          next.splice(index, 1);
          commitWishTexts(next);
        });
        li.appendChild(span);
        li.appendChild(del);
        wishListEl.appendChild(li);
      });
    }

    function commitWishTexts(next) {
      settings.wishTexts = next;
      opts.save();
      if (opts.onWishTextsChange) opts.onWishTextsChange(next);
      renderWishList();
    }

    function addWishFromInput() {
      var text = wishNewInput.value.trim();
      if (!text) return;
      wishNewInput.value = "";
      commitWishTexts(settings.wishTexts.concat([text]));
    }

    /* ---------- 界面同步（打开时 / 重置后） ---------- */
    function syncUI() {
      var autoTarget = window.XC_CONFIG.getNewYearTarget();
      modeSelect.options[0].textContent =
        "自动（新年 " + autoTarget.getFullYear() + "-01-01 00:00）";
      modeSelect.value = settings.countdownMode;
      fieldDatetime.hidden = settings.countdownMode !== "datetime";
      fieldDuration.hidden = settings.countdownMode !== "duration";
      customTargetInput.value = settings.customTarget;
      durationInputs.days.value = settings.durationDays;
      durationInputs.hours.value = settings.durationHours;
      durationInputs.minutes.value = settings.durationMinutes;
      durationInputs.seconds.value = settings.durationSeconds;
      styleSelect.value = settings.countdownStyle;
      endTextInput.value = settings.endText;
      showSettingsButtonInput.checked = settings.showSettingsButton;
      showWishInput.checked = settings.showWish;
      showDanmakuInput.checked = settings.showDanmaku;
      sloganInput.value = settings.slogan;
      soundInput.checked = settings.soundEnabled;
      sliders.forEach(function (input) {
        var key = input.getAttribute("data-setting");
        input.value = settings[key];
        var valEl = root.querySelector("#xc-val-" + key);
        if (valEl) valEl.textContent = formatNumber(settings[key]);
      });
      renderWishList();
    }

    /* ---------- 事件绑定 ---------- */
    modeSelect.addEventListener("change", function () {
      settings.countdownMode = modeSelect.value;
      opts.save();
      syncUI();
      if (opts.onCountdownChange) opts.onCountdownChange();
    });

    customTargetInput.addEventListener("change", function () {
      settings.customTarget = customTargetInput.value;
      opts.save();
      if (opts.onCountdownChange) opts.onCountdownChange();
    });

    function bindDurationInput(input, key, max) {
      input.addEventListener("change", function () {
        var value = parseInt(input.value, 10);
        if (!isFinite(value) || value < 0) value = 0;
        if (typeof max === "number" && value > max) value = max;
        settings[key] = value;
        input.value = value;
        opts.save();
        if (opts.onCountdownChange) opts.onCountdownChange();
      });
    }
    bindDurationInput(durationInputs.days, "durationDays");
    bindDurationInput(durationInputs.hours, "durationHours", 23);
    bindDurationInput(durationInputs.minutes, "durationMinutes", 59);
    bindDurationInput(durationInputs.seconds, "durationSeconds", 59);

    styleSelect.addEventListener("change", function () {
      settings.countdownStyle = styleSelect.value;
      opts.save();
      if (opts.onStyleChange) opts.onStyleChange(styleSelect.value);
    });

    endTextInput.addEventListener("change", function () {
      settings.endText = endTextInput.value;
      opts.save();
      if (opts.onCountdownChange) opts.onCountdownChange();
    });

    showSettingsButtonInput.addEventListener("change", function () {
      settings.showSettingsButton = showSettingsButtonInput.checked;
      opts.save();
      applyFabVisibility();
    });

    showWishInput.addEventListener("change", function () {
      settings.showWish = showWishInput.checked;
      opts.save();
      if (opts.onShowWishChange) opts.onShowWishChange(showWishInput.checked);
    });

    showDanmakuInput.addEventListener("change", function () {
      settings.showDanmaku = showDanmakuInput.checked;
      opts.save();
      if (opts.onShowDanmakuChange) opts.onShowDanmakuChange(showDanmakuInput.checked);
    });

    sloganInput.addEventListener("change", function () {
      settings.slogan = sloganInput.value;
      opts.save();
      if (opts.onSloganChange) opts.onSloganChange(sloganInput.value);
    });

    soundInput.addEventListener("change", function () {
      settings.soundEnabled = soundInput.checked;
      opts.save();
      if (opts.onSoundChange) opts.onSoundChange(soundInput.checked);
    });

    sliders.forEach(function (input) {
      input.addEventListener("input", function () {
        var key = input.getAttribute("data-setting");
        var value = parseFloat(input.value);
        if (!isFinite(value)) return;
        settings[key] = value;
        var valEl = root.querySelector("#xc-val-" + key);
        if (valEl) valEl.textContent = formatNumber(value);
        opts.save();
        if (key === "volume" && opts.onVolumeChange) opts.onVolumeChange(value);
      });
    });

    wishAddBtn.addEventListener("click", addWishFromInput);
    wishNewInput.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        addWishFromInput();
      }
    });

    resetBtn.addEventListener("click", function () {
      if (opts.onReset) opts.onReset();
      syncUI();
      applyFabVisibility();
    });

    /* ---------- 设置按钮显示 / 隐藏 ---------- */
    var drawerOpen = false;
    var fabRevealTimer = null;

    function clearFabRevealTimer() {
      if (fabRevealTimer) {
        window.clearTimeout(fabRevealTimer);
        fabRevealTimer = null;
      }
    }

    /* 隐藏按钮（右上角保留隐形感应区） */
    function hideFab() {
      if (settings.showSettingsButton || drawerOpen) return;
      fab.classList.add("xc-settings-fab--hidden");
    }

    /* 暂时显示按钮（隐藏模式下悬停 / 点击感应区触发；autoHide 为 true 时 5 秒后自动隐去） */
    function revealFab(autoHide) {
      if (settings.showSettingsButton) return;
      clearFabRevealTimer();
      fab.classList.remove("xc-settings-fab--hidden");
      if (autoHide) {
        fabRevealTimer = window.setTimeout(function () {
          fabRevealTimer = null;
          if (!drawerOpen) hideFab();
        }, 5000);
      }
    }

    /* 按设置应用按钮状态 */
    function applyFabVisibility() {
      if (settings.showSettingsButton) {
        clearFabRevealTimer();
        fabHotspot.style.display = "none";
        fab.classList.remove("xc-settings-fab--hidden");
      } else {
        fabHotspot.style.display = "block";
        if (!drawerOpen) fab.classList.add("xc-settings-fab--hidden");
      }
    }

    fabHotspot.addEventListener("pointerenter", function (ev) {
      if (ev.pointerType === "mouse") revealFab(false);
    });
    fabHotspot.addEventListener("pointerleave", function (ev) {
      if (ev.pointerType !== "mouse") return;
      var to = ev.relatedTarget;
      if (to && (to === fab || fab.contains(to))) return;
      hideFab();
    });
    fabHotspot.addEventListener("click", function (ev) {
      ev.stopPropagation();
      revealFab(true);
    });
    fab.addEventListener("pointerenter", function (ev) {
      if (ev.pointerType === "mouse") revealFab(false);
    });
    fab.addEventListener("pointerleave", function (ev) {
      if (ev.pointerType !== "mouse") return;
      var to = ev.relatedTarget;
      if (to && (to === fabHotspot || fabHotspot.contains(to))) return;
      hideFab();
    });

    applyFabVisibility();

    /* ---------- 打开 / 关闭 ---------- */
    var closeTimer = null;

    function open() {
      if (closeTimer) {
        window.clearTimeout(closeTimer);
        closeTimer = null;
      }
      drawerOpen = true;
      clearFabRevealTimer();
      syncUI();
      root.hidden = false;
      /* 强制一次重排以触发滑入动画 */
      void root.offsetWidth;
      root.classList.add("open");
    }

    function close() {
      drawerOpen = false;
      clearFabRevealTimer();
      root.classList.remove("open");
      if (closeTimer) window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(function () {
        closeTimer = null;
        if (!root.classList.contains("open")) root.hidden = true;
      }, 230);
      /* 隐藏模式下关闭抽屉后按钮重新隐藏，保持画面干净 */
      hideFab();
    }

    fab.addEventListener("click", function (ev) {
      ev.stopPropagation();
      open();
    });

    /* 抽屉内的点击不冒泡到页面，避免操作设置时触发烟花 */
    root.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var actionEl = ev.target.closest ? ev.target.closest('[data-action="close"]') : null;
      if (actionEl) close();
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !root.hidden) close();
    });

    return {
      open: open,
      close: close,
      refresh: syncUI
    };
  }

  window.XC_SETTINGS_DIALOG = {
    createSettingsDialog: createSettingsDialog
  };
})();
