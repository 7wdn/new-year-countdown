/*
 * 设置存储：默认值合并、localStorage 持久化、重置
 * 读取：window.XC_SETTINGS.values
 */
(function () {
  "use strict";

  var cfg = window.XC_CONFIG;
  var PERSIST_KEYS = cfg.PERSIST_KEYS;
  var listeners = [];

  /* 校验单个保存值是否合法，防止脏数据导致页面异常 */
  function isValidValue(key, value) {
    if (key === "countdownStyle") {
      return value === "random" || value === "card" || value === "flip";
    }
    if (key === "countdownMode") {
      return value === "default" || value === "datetime" || value === "duration";
    }
    if (key === "wishTexts") {
      return (
        Array.isArray(value) &&
        value.every(function (text) {
          return typeof text === "string";
        })
      );
    }
    var def = cfg.DEFAULT_SETTINGS[key];
    if (typeof def === "string") return typeof value === "string";
    if (typeof def === "boolean") return typeof value === "boolean";
    if (typeof def === "number") return typeof value === "number" && isFinite(value);
    return false;
  }

  function loadSaved() {
    try {
      var raw = localStorage.getItem(cfg.STORAGE_KEY);
      if (!raw) return {};
      var data = JSON.parse(raw);
      if (!data || typeof data !== "object") return {};
      var out = {};
      PERSIST_KEYS.forEach(function (key) {
        if (Object.prototype.hasOwnProperty.call(data, key) && isValidValue(key, data[key])) {
          out[key] = Array.isArray(data[key]) ? data[key].slice() : data[key];
        }
      });
      return out;
    } catch (err) {
      return {};
    }
  }

  /* 合并后的当前设置（属性会被原地修改，改动后调用 save()） */
  var values = Object.assign({}, cfg.DEFAULT_SETTINGS, loadSaved());
  values.wishTexts = values.wishTexts.slice();

  function save() {
    try {
      var data = {};
      PERSIST_KEYS.forEach(function (key) {
        data[key] = values[key];
      });
      localStorage.setItem(cfg.STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      /* 隐私模式等场景 localStorage 不可用时静默降级为不持久化 */
    }
  }

  function notify(key) {
    listeners.forEach(function (fn) {
      fn(key, values[key]);
    });
  }

  function set(key, value) {
    values[key] = value;
    save();
    notify(key);
  }

  /* 恢复默认设置并清空本地存储 */
  function reset() {
    Object.keys(cfg.DEFAULT_SETTINGS).forEach(function (key) {
      var def = cfg.DEFAULT_SETTINGS[key];
      values[key] = Array.isArray(def) ? def.slice() : def;
    });
    try {
      localStorage.removeItem(cfg.STORAGE_KEY);
    } catch (err) {}
    notify("*");
  }

  window.XC_SETTINGS = {
    values: values,
    save: save,
    set: set,
    reset: reset,
    onChange: function (fn) {
      listeners.push(fn);
    }
  };
})();
