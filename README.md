# 新年倒计时

**在线预览：<https://7wdn.github.io/new-year-countdown/>**

![新年倒计时主界面：烟花绽放](docs/screenshots/hero.jpg)

双击 `index.html` 即可在浏览器中打开（无需启动服务、无需联网），包含烟花特效、新年倒计时、愿望弹幕和可持久化的设置抽屉，适配桌面、平板与手机。**年份自动推算，每年都可直接使用，无需改代码。**

## 截图

| 翻页时钟样式 | 隐藏设置按钮（截图 / 录屏用） |
| --- | --- |
| ![翻页时钟样式](docs/screenshots/flip-clock.jpg) | ![隐藏设置按钮后的干净画面](docs/screenshots/settings-hidden.jpg) |

| 设置抽屉：倒计时 / 内容 | 设置抽屉：烟花 / 音效 |
| --- | --- |
| ![设置抽屉上半部分](docs/screenshots/settings-drawer.jpg) | ![设置抽屉下半部分](docs/screenshots/settings-drawer-more.jpg) |

| 手机端主页面 | 手机端设置抽屉 |
| --- | --- |
| <img src="docs/screenshots/mobile.jpg" width="280" alt="手机端主页面"> | <img src="docs/screenshots/mobile-settings.jpg" width="280" alt="手机端设置抽屉"> |

## 年份自动推算

倒计时目标自动取「下一个新年」（1 月 1 日 00:00，本地时间）：

- 1 月 1 日之前：倒计时到次年 1 月 1 日（例如 2026-12-31 → 2027-01-01）
- 1 月份内：展示「新年伊始」结束状态（刚刚过去的新年）
- 2 月起：自动倒计时到下一年 1 月 1 日（例如 2027-02-01 → 2028-01-01）

页面标题、大标题年份、愿望输入框占位符、副标题里的 `{year}` 都会随目标年份自动更新，无需手动改年份。如需指定其他时间，可用设置抽屉的「自定义时间 / 相对时长」。

## 目录结构

```
new-year-countdown/
├── index.html              页面入口（按顺序加载 vendor 与 src 下的脚本）
├── css/
│   ├── app.css             页面样式（Tailwind 工具类 + 内嵌 Geist 字体）
│   ├── flip-clock.css      翻页时钟样式
│   ├── layout.css          布局补充（倒计时挂载容器）
│   └── settings-dialog.css 设置抽屉样式（含手机 / 横屏自适应）
├── assets/                 站点图标
├── docs/screenshots/       README 截图
├── vendor/                 第三方库（保留压缩版本，未改动逻辑）
│   ├── three.min.js        three.js + 后处理（EffectComposer / RenderPass / UnrealBloomPass）
│   └── flip-clock.min.js   翻页时钟倒计时
└── src/                    项目源码（未压缩，可读）
    ├── config.js           常量与默认配置（新年推算、文案、默认参数）
    ├── settings.js         设置存储：默认值合并、localStorage 持久化、重置
    ├── audio.js            音效引擎（Web Audio 合成爆炸声）
    ├── fireworks.js        烟花场景：火箭、粒子爆炸、辉光、点击发射
    ├── countdown.js        倒计时：玻璃卡片 / 翻页时钟两种样式
    ├── wish.js             愿望弹幕层与愿望输入框
    ├── settings-dialog.js  设置抽屉（分类配置、重置）
    └── app.js              入口：页面骨架与各模块装配
```

## 设置抽屉

点击右上角「设置」打开右侧半透明抽屉（手机上为全屏抽屉），分为四类：

- **倒计时**：目标（自动下一个新年 / 自定义时间 / 相对时长天-时-分-秒）、倒计时样式（随机 / 玻璃卡片 / 翻页时钟）、结束文案
- **内容**：显示设置按钮、显示愿望输入框、显示愿望弹幕、副标题文案（留空随机，支持 `{year}` 占位符）、内置愿望弹幕列表（可增删）
- **烟花**：粒子数量、粒子大小、淡出速度、爆炸力度、悬停时长、重力
- **音效**：音效开关、音量

底部有「重置设置」（恢复默认并清空已保存配置）和「完成」。所有设置改动即时生效，并自动保存到浏览器 `localStorage`（键名 `new-year-countdown-settings`），刷新或重新打开页面后保持。抽屉内操作不会触发页面点击放烟花。

「显示设置按钮」取消勾选后右上角按钮完全隐藏（适合截图 / 录屏）：桌面端把鼠标移到右上角会浮现按钮、移开即消失；手机 / 平板点击右上角会显示按钮（5 秒不操作自动隐去），点它即可打开设置。该开关同样会持久化，重置设置后按钮恢复显示。

## 修改默认文案

- 默认愿望、默认副标题、默认参数：改 `src/config.js`
- 页面初始标题与描述：改 `index.html`（打开后由脚本按目标年份自动更新）

## 第三方库说明

`vendor/` 下为原站打包的第三方库压缩代码，仅提取为独立文件并暴露全局变量（`window.THREE`、`window.FlipClockCountdown`），未改动内部逻辑；项目自身代码全部在 `src/` 下，未压缩、已按职责拆分。
