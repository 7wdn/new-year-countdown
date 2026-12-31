/*
 * 项目常量与默认配置
 * 年份自动推算（下一个新年），无需每年改代码；文案 / 默认参数也在这里改
 */
(function () {
  "use strict";

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  /* 格式化为 datetime-local 需要的 "YYYY-MM-DDTHH:mm"（本地时间） */
  function formatLocalDateTime(date) {
    return (
      date.getFullYear() +
      "-" +
      pad2(date.getMonth() + 1) +
      "-" +
      pad2(date.getDate()) +
      "T" +
      pad2(date.getHours()) +
      ":" +
      pad2(date.getMinutes())
    );
  }

  /*
   * 自动计算倒计时目标：下一个新年（1 月 1 日 00:00，本地时间）
   *  - 1 月份仍属于刚过去的新年（页面展示「新年伊始」状态）
   *  - 其余月份倒计时到明年 1 月 1 日
   * 例如：2026-12-31 -> 2027-01-01；2027-01-15 -> 2027-01-01（已结束）；
   *       2027-02-01 -> 2028-01-01
   */
  function getNewYearTarget(now) {
    now = now || new Date();
    var year = now.getFullYear();
    if (now.getMonth() === 0) return new Date(year, 0, 1, 0, 0, 0, 0);
    return new Date(year + 1, 0, 1, 0, 0, 0, 0);
  }

  /* 默认飘屏愿望（弹幕） */
  var WISH_TEXTS = [
    "身体健康，万事如意",
    "Keep coding, keep creating.",
    "愿所有梦想都成真",
    "暴富!",
    "家人平安",
    "升职加薪",
    "去环游世界",
    "Happy New Year!",
    "不再脱发",
    "找到另一半",
    "代码无Bug",
    "工资翻倍",
    "早睡早起",
    "学会新技能",
    "天天开心"
  ];

  /* 副标题候选文案（未自定义时每次加载随机选一条；{year} 会替换为目标年份） */
  var SLOGANS = [
    "跨越界限 · 预见未来",
    "新的开始，新的希望",
    "迎接挑战，创造辉煌",
    "梦想起航，未来可期",
    "携手共进，共创未来",
    "拥抱变化，迎接{year}",
    "创新无限，未来可期",
    "点亮希望，照亮未来",
    "迈向成功，迎接新年",
    "新年新气象，未来更精彩",
    "万马踏青，万象更新",
    "未来已来，携手同行"
  ];

  /* 全部可调参数默认值（含未暴露到弹窗的内部参数） */
  var DEFAULT_SETTINGS = {
    /* 倒计时 */
    countdownMode: "default", /* default 自动下一个新年 | datetime 自定义时间 | duration 相对时长 */
    customTarget: formatLocalDateTime(getNewYearTarget()),
    durationDays: 0,
    durationHours: 0,
    durationMinutes: 0,
    durationSeconds: 0,
    countdownStyle: "random", /* random | card | flip */
    endText: "", /* 留空使用自动文案 */
    /* 内容 */
    showSettingsButton: true,
    showWish: true,
    showDanmaku: true,
    slogan: "", /* 留空随机显示内置副标题 */
    wishTexts: WISH_TEXTS.slice(),
    /* 粒子 */
    particleCount: 23000,
    particleSize: 0.8,
    fadeSpeed: 0.00482,
    /* 物理 */
    explosionForce: 3.3975,
    hoverDuration: 1.5,
    gravity: 0.00265,
    friction: 0.95494,
    /* 烟花发射 */
    rocketSpeed: 1,
    rocketSize: 2,
    bloomStrength: 1.495,
    bloomRadius: 0.5,
    trailOpacity: 0.39707,
    autoLaunch: true,
    launchInterval: 3856.5,
    /* 音效 */
    soundEnabled: true,
    volume: 0.5
  };

  /* 需要保存到 localStorage 的设置项（即设置弹窗里可编辑的那些） */
  var PERSIST_KEYS = [
    "countdownMode",
    "customTarget",
    "durationDays",
    "durationHours",
    "durationMinutes",
    "durationSeconds",
    "countdownStyle",
    "endText",
    "showSettingsButton",
    "showWish",
    "showDanmaku",
    "slogan",
    "wishTexts",
    "particleCount",
    "particleSize",
    "fadeSpeed",
    "explosionForce",
    "hoverDuration",
    "gravity",
    "soundEnabled",
    "volume"
  ];

  window.XC_CONFIG = {
    /* 设置持久化到 localStorage 的键名 */
    STORAGE_KEY: "new-year-countdown-settings",
    getNewYearTarget: getNewYearTarget,
    formatLocalDateTime: formatLocalDateTime,
    WISH_TEXTS: WISH_TEXTS,
    SLOGANS: SLOGANS,
    DANMAKU_COLORS: ["#FF69B4", "#FFD700", "#00FFFF", "#FF4500", "#ADFF2F", "#FFFFFF"],
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    PERSIST_KEYS: PERSIST_KEYS
  };
})();
