/*
 * 愿望弹幕与输入框
 *  - 弹幕层：内置愿望 + 用户提交的愿望，从右向左飘过屏幕
 *  - 输入框：提交后生成一条金色愿望弹幕并触发烟花
 */
(function () {
  "use strict";

  var cfg = window.XC_CONFIG;

  /* 生成一条弹幕的数据（随机颜色 / 高度 / 速度） */
  function createDanmaku(text, id, isDefault, isUserWish) {
    var duration = 10 + 15 * Math.random();
    var delay = isDefault ? -Math.random() * duration : 0;
    return {
      id: id,
      text: text,
      y: Math.random() > 0.5 ? 5 + 25 * Math.random() : 70 + 20 * Math.random(),
      color: isUserWish
        ? "#FFD700"
        : cfg.DANMAKU_COLORS[Math.floor(Math.random() * cfg.DANMAKU_COLORS.length)],
      duration: duration,
      delay: delay,
      scale: isUserWish ? 1.5 : 0.8 + 0.4 * Math.random(),
      isUserWish: isUserWish,
      isDefault: isDefault,
      el: null
    };
  }

  /* 生成弹幕 DOM 节点 */
  function createDanmakuElement(item) {
    var el = document.createElement("div");
    var extraClass = item.isUserWish
      ? "border-2 border-yellow-400 bg-black/50 px-4 py-2 rounded-full shadow-[0_0_15px_rgba(255,215,0,0.5)] z-10"
      : "";
    el.className =
      "absolute whitespace-nowrap font-bold animate-danmaku hover:z-20 hover:pause-animation cursor-default pointer-events-auto " +
      extraClass;
    el.style.top = item.y + "%";
    el.style.color = item.color;
    el.style.transform = "scale(" + item.scale + ")";
    el.style.textShadow = "0 0 10px " + item.color + "80";
    el.style.opacity = item.isUserWish ? "1" : "0.8";
    el.style.animationDuration = item.duration + "s";
    el.style.animationDelay = item.delay + "s";
    el.style.left = "0";
    el.style.willChange = "transform";

    el.appendChild(document.createTextNode(item.text));
    if (item.isUserWish) {
      var star = document.createElement("span");
      star.className = "ml-2 text-sm";
      star.textContent = "✨";
      el.appendChild(star);
    }
    return el;
  }

  /*
   * 初始化愿望模块
   * opts: { layerEl, formEl, inputEl, texts, onSubmit }
   */
  function initWish(opts) {
    var layerEl = opts.layerEl;
    var items = [];
    var nextId = 0;

    function addItem(item) {
      item.el = createDanmakuElement(item);
      items.push(item);
      layerEl.appendChild(item.el);
    }

    function removeItem(item) {
      var index = items.indexOf(item);
      if (index >= 0) items.splice(index, 1);
      if (item.el && item.el.parentNode) item.el.parentNode.removeChild(item.el);
    }

    /* 重建内置愿望弹幕（保留用户已提交的愿望） */
    function setDefaultWishes(texts) {
      items
        .filter(function (item) {
          return item.isDefault;
        })
        .slice()
        .forEach(removeItem);
      (texts || []).forEach(function (text) {
        addItem(createDanmaku(text, nextId++, true, false));
      });
    }

    setDefaultWishes(opts.texts);

    opts.formEl.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var text = opts.inputEl.value;
      if (!text.trim()) return;
      addItem(createDanmaku(text, nextId++, false, true));
      opts.inputEl.value = "";
      if (opts.onSubmit) opts.onSubmit();
    });

    return {
      addWish: function (text) {
        addItem(createDanmaku(text, nextId++, false, true));
      },
      setDefaultWishes: setDefaultWishes
    };
  }

  window.XC_WISH = {
    initWish: initWish
  };
})();
