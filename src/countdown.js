/*
 * 倒计时组件：两种视觉样式
 *  - card  玻璃卡片样式
 *  - flip  翻页时钟样式（依赖 vendor/flip-clock.min.js）
 *  - random 每次挂载时 50/50 随机二选一
 */
(function () {
  "use strict";

  var DEFAULT_LABELS = ["DAYS", "HOURS", "MINUTES", "SECONDS"];

  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  function toTimestamp(target) {
    return typeof target === "string" ? new Date(target).getTime() : target.getTime();
  }

  function resolveStyle(style) {
    if (style === "flip" || style === "card") return style;
    return Math.random() > 0.5 ? "flip" : "card";
  }

  /* ---------- 玻璃卡片倒计时 ---------- */
  function createCardCountdown(opts) {
    var targetTime = toTimestamp(opts.target);
    var root = document.createElement("div");
    root.className =
      "w-full max-w-4xl bg-white/5 backdrop-blur-xl border border-white/10 rounded-4xl p-6 md:p-12 shadow-2xl " +
      (opts.className || "");

    var grid = document.createElement("div");
    grid.className = "grid grid-cols-4 gap-4 md:gap-8 divide-x divide-white/10";

    var valueEls = [];
    DEFAULT_LABELS.forEach(function (label, index) {
      var cell = document.createElement("div");
      cell.className = "flex flex-col items-center justify-center" + (index === 0 ? " pl-0" : "");

      var relative = document.createElement("div");
      relative.className = "relative";

      var valueEl = document.createElement("div");
      valueEl.className =
        "text-3xl md:text-6xl lg:text-7xl font-bold text-white font-mono tabular-nums tracking-tight drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]";
      valueEl.textContent = "00";

      var glow = document.createElement("div");
      glow.className = "absolute inset-0 bg-cyan-400/20 blur-xl rounded-full -z-10";

      relative.appendChild(valueEl);
      relative.appendChild(glow);

      var labelEl = document.createElement("div");
      labelEl.className =
        "text-[10px] md:text-xs text-gray-400 mt-2 md:mt-4 font-medium tracking-widest uppercase";
      labelEl.textContent = label;

      cell.appendChild(relative);
      cell.appendChild(labelEl);
      grid.appendChild(cell);
      valueEls.push(valueEl);
    });

    var endBox = document.createElement("div");
    endBox.className = "py-12 text-center";
    endBox.style.display = "none";
    var endTextEl = document.createElement("div");
    endTextEl.className =
      "text-3xl md:text-5xl lg:text-6xl font-extrabold text-white font-mono tracking-tight";
    if (opts.endText) endTextEl.textContent = opts.endText;
    endBox.appendChild(endTextEl);

    root.appendChild(grid);
    root.appendChild(endBox);

    var ended = false;
    var fired = false;

    function setValues(values) {
      for (var i = 0; i < valueEls.length; i++) {
        valueEls[i].textContent = pad2(values[i]);
      }
    }

    function tick() {
      var remaining = targetTime - Date.now();
      if (remaining > 0) {
        ended = false;
        fired = false;
        setValues([
          Math.floor(remaining / 86400000),
          Math.floor((remaining / 3600000) % 24),
          Math.floor((remaining / 1000 / 60) % 60),
          Math.floor((remaining / 1000) % 60)
        ]);
      } else {
        setValues([0, 0, 0, 0]);
        ended = true;
        if (!fired) {
          fired = true;
          if (opts.onEnd) opts.onEnd();
        }
      }
      var showEnd = ended && !!opts.endText;
      grid.style.display = showEnd ? "none" : "";
      endBox.style.display = showEnd ? "" : "none";
    }

    tick();
    var timer = window.setInterval(tick, 1000);

    return {
      element: root,
      destroy: function () {
        window.clearInterval(timer);
      }
    };
  }

  /* ---------- 翻页时钟倒计时 ---------- */
  function createFlipCountdown(opts) {
    var targetDate = typeof opts.target === "string" ? new Date(opts.target) : opts.target;
    var targetTime = targetDate.getTime();
    var labels = opts.labels || DEFAULT_LABELS;

    var root = document.createElement("div");
    if (opts.className) root.className = opts.className;

    var instance = null;
    var endedShown = false;
    var fired = false;
    var destroyed = false;

    function unmountInstance() {
      if (instance && instance.unmount) instance.unmount();
      instance = null;
    }

    function showEndBlock() {
      root.innerHTML = "";
      if (!opts.endText) return;
      var wrap = document.createElement("div");
      wrap.className = "text-center py-8";
      var text = document.createElement("div");
      text.className = "text-3xl md:text-6xl lg:text-7xl font-extrabold text-white font-mono";
      text.textContent = opts.endText;
      wrap.appendChild(text);
      root.appendChild(wrap);
    }

    function showEndedState() {
      unmountInstance();
      if (!endedShown) {
        showEndBlock();
        endedShown = true;
      }
    }

    function initClock() {
      if (destroyed) return;
      if (Date.now() >= targetTime) {
        showEndedState();
        return;
      }
      try {
        var lib = window.FlipClockCountdown;
        unmountInstance();
        root.innerHTML = "";
        endedShown = false;
        instance = lib.flipClock({
          parent: root,
          face: lib.elapsedTime({ to: targetDate, format: "[DD][hh][mm][ss]" }),
          theme: lib.theme({
            dividers: ":",
            labels: labels.map(function (label) {
              return [label];
            }),
            css: lib.css({ fontSize: "clamp(2rem, 6vw, 6rem)" })
          })
        });
      } catch (err) {
        console.error("Failed to init FlipClockCountdown:", err);
      }
    }

    function tick() {
      if (Date.now() >= targetTime) {
        showEndedState();
        if (!fired) {
          fired = true;
          if (opts.onEnd) opts.onEnd();
        }
      } else {
        fired = false;
      }
    }

    initClock();
    var timer = window.setInterval(tick, 1000);

    return {
      element: root,
      destroy: function () {
        destroyed = true;
        window.clearInterval(timer);
        unmountInstance();
      }
    };
  }

  /* 挂载到容器，可在两种样式间切换 */
  function mountCountdown(container, opts) {
    var handle = null;

    function render(style) {
      if (handle && handle.destroy) handle.destroy();
      container.innerHTML = "";
      var resolved = resolveStyle(style);
      if (resolved === "flip") {
        handle = createFlipCountdown({
          target: opts.target,
          endText: opts.endText,
          onEnd: opts.onEnd,
          labels: opts.labels
        });
      } else {
        handle = createCardCountdown({
          target: opts.target,
          endText: opts.endText,
          onEnd: opts.onEnd,
          className: opts.cardClassName
        });
      }
      container.appendChild(handle.element);
    }

    render(opts.style);

    return {
      setStyle: function (style) {
        render(style);
      },
      destroy: function () {
        if (handle && handle.destroy) handle.destroy();
        handle = null;
        container.innerHTML = "";
      }
    };
  }

  window.XC_COUNTDOWN = {
    mountCountdown: mountCountdown
  };
})();
