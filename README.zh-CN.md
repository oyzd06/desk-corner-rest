# 桌角小憩 · 轻境·桌面心境效率空间

面向备考、课业与办公自律的轻量化 Windows 桌面应用。核心理念：**理性主链路 + 情绪副链路** —— 以任务、日程、专注为效率主线，以右下角收起的心境浮卡与桌角陪伴小熊为温和副线，任务始终为主，情绪元素不抢焦点。

[English README](README.md) · [下载安装包（v1.0.0）](https://github.com/oyzd06/desk-corner-rest/releases/tag/v1.0.0) · [报告问题](https://github.com/oyzd06/desk-corner-rest/issues)

## 下载 Windows 安装包

| 文件 | 说明 | SHA256 |
|------|------|--------|
| [DeskCornerRest-1.0.0-x64-setup.exe](https://github.com/oyzd06/desk-corner-rest/releases/download/v1.0.0/DeskCornerRest-1.0.0-x64-setup.exe) | NSIS 安装包（推荐），一路下一步装到开始菜单 | `6abd65dea0efeca5369f37622ae1a15b687db1acae0aeec88982b409d0ad3890` |
| [DeskCornerRest-1.0.0-portable.exe](https://github.com/oyzd06/desk-corner-rest/releases/download/v1.0.0/DeskCornerRest-1.0.0-portable.exe) | 便携版，双击即用、不写入系统 | `e15c42f24aba268777539ef34c7ec02acffcf8b91848564707f12d1b41b81d26` |

> 系统要求 Windows 10+ x64。安装包未做代码签名，首次运行若出现 SmartScreen 提示请选择「更多信息 → 仍要运行」。
> 下载后可用 `Get-FileHash .\DeskCornerRest-1.0.0-x64-setup.exe -Algorithm SHA256` 校验完整性。

> ⚠️ **升级安装时若提示「桌角小憩无法关闭」**：这是因为旧版设计为「关闭窗口 = 隐藏到托盘」，进程仍在后台运行。请先到右下角托盘右键图标 →「退出」，或在任务管理器结束所有「桌角小憩」进程，再重新运行安装包并点「重试」。

---

## 一、技术方案

| 层次 | 选型 | 理由 |
| --- | --- | --- |
| 桌面运行时 | Electron 28 | Windows 10+ 原生体验、系统托盘、本地文件访问、成熟安装包生态 |
| 渲染层 | React 18 + TypeScript 5 | 复杂交互状态管理、类型安全 |
| 构建 | Vite 5 + electron-builder 24 | 秒级热更新、一条命令产出 NSIS 安装包与便携版 |
| 状态 | Zustand 4 | 轻量、订阅精细、易做防抖持久化 |
| 存储 | 本地 JSON（用户数据目录）+ IPC | 静默、原子写入、无网络请求 |
| 音频 | Web Audio API 实时合成白噪音 | 无音频文件、无网络、隐私友好 |
| 图标 | 纯 Node 脚本生成 PNG/ICO | 零外部素材依赖，构建可复现 |

支持平台：**Windows 10 及以上（x64，可选 ia32）**。

---

## 二、优先级与已实现范围

### P0 必做（已全部实现）

- **任务三层**：收件箱 / 项目 / 目标；P0–P2 优先级、截止时间、认知负荷（轻/中/重）、进度条、状态流转
- **今日聚焦**：最多三件事，星标切换，超出自动拦截并提示
- **任务交互**：拖拽排序、双击详情、快速添加、搜索、状态/优先级筛选、删除进回收站
- **日程**：今日时间轴（24 小时刻度、当前时间线）、周视图、任务与时间块双向绑定
- **排期**：未排期任务池拖拽入轴、时间块拖拽移动、底部把手拖动改时长、15 分钟吸附、冲突高亮提示
- **专注**：开始/暂停/继续/完成、中断原因记录（预设 + 自定义）、时长预设、关联任务
- **统计**：日/周完成率、时长、中断次数、时长分布柱状图、最近记录列表
- **数据**：输入防抖 500ms 自动保存、原子写入、快照（保留最近 30 个）、回收站恢复、JSON/Markdown 导出、周复盘
- **今日首页**：把"快速捕获 → 今日聚焦三件事 → 今日专注 → 今日时间轴 → 此刻心境 → 一周回看"整合为一屏，作为理性主链路起点
- **布局**：48px 顶导（今日 / 任务 / 日程 / 统计 / 归档）+ 240px/64px 可折叠侧栏 + 12 列工作区 + 32px 状态栏 + 右下浮层
- **视觉**：严格设计令牌——背景 #F6F4EF、表面 rgba(255,255,255,0.72)+blur(12px)、主色 #8FA99B、辅色 #C9B8A8、主文字 #2F3437、弱文字 #7A8288、警示 #C98B7A；卡片圆角 16px、按钮 10px、分层阴影 0 8px 24px rgba(47,52,55,.08)、动效 200ms cubic-bezier(.22,1,.36,1)
- **交互**：Ctrl/Cmd+K 命令面板、Esc 关闭、侧栏收纳、窗口自适应、专注模式隐藏侧栏与底栏、托盘常驻与菜单
- **空状态引导**：今日聚焦三件事占位引导，避免空白压迫感

### P1 补充（已实现）

- 心境卡片（右下默认收起为轻松熊小团，展开一键记录 calm/focus/tired/anxious，精灵随心境/完成/低干扰切换姿态）
- **桌角陪伴精灵「轻松熊」**：立体黏土质感的治愈桌宠小熊（暖棕圆头/奶油黄内耳口鼻/豆眼/抱黄色零食袋坐姿），经抠图处理为透明背景并融入莫兰迪低饱和界面，作为情绪副链路的视觉锚点。默认右下贴边收起为 60px 小团/半隐坐姿，点击展开。状态联动：calm 端坐呼吸、focus 半隐旁坐点头、tired 闭眼打盹、anxious 递零食安抚、任务完成点头+微光爱心、低干扰闭眼小憩；全部 180—220ms 缓动并遵循系统减弱动效偏好。*（课程概念设计与非商业演示，IP 融合原型角色）*
- 低干扰模式（降饱和 + 隐藏装饰信息）
- 导出 JSON / Markdown
- 周复盘（文本 + 复制 + Markdown 导出）
- 心境热力图（按周展示主导情绪）
- 本地呼吸节奏（4-4-6）与 Web Audio 白噪音（雨声/海浪/林间/咖啡馆）
- 系统托盘：显示/隐藏、快速记录心境、切换专注模式、打开数据目录、关于、退出
- 专注完成 Windows 系统通知；单实例锁；便携版打包目标；偏好设置弹窗

### P2 可扩展（本版已落地）

- **主题自定义**：偏好设置中切换灰绿 / 米棕 / 雾蓝三套莫兰迪配色（CSS 令牌热切换）
- **快捷键自定义**：命令面板组合键可在 Ctrl/Cmd + K / J / P / M 间切换
- **JSON 导入迁移**：导入前自动创建快照，字段自动迁移补齐

尚未实现：云同步 / 多端同步、插件系统、日历订阅（iCal）、自然语言输入、AI 复盘建议、系统级全局热键。

---

## 三、环境依赖与权限

### 必需

- **Node.js 18 LTS 及以上**（建议 18.20+ 或 20.x），npm 9+
- **Windows 10 64 位及以上**
- 首次 `npm install` 需联网下载依赖与 Electron 二进制

### 构建安装包额外需要

- Windows 下 `electron-builder` 使用内置 NSIS，无需单独安装 NSIS
- 代码签名证书（**可选**）：未配置签名时安装包可正常安装，SmartScreen 可能提示未知发布者

### 应用运行权限

- **不需要管理员权限**：数据写入 `%APPDATA%/桌角小憩`（installer 为 per-user）
- 需要文件系统读写（用户数据目录）、系统托盘、通知权限
- 白噪音使用 Web Audio，不涉及麦克风/摄像头权限
- 应用不申请网络权限，所有数据本地存储、无遥测

---

## 四、安装依赖与开发运行

```bash
cd desk-corner-rest
npm install
npm run dev
```

`npm run dev` 会并行启动 Vite（127.0.0.1:5173）与 Electron，窗口出现。

```bash
npm run typecheck   # 类型检查
npm run build       # 构建渲染层与主进程
```

---

## 五、打包命令与输出路径

```bash
npm run dist        # NSIS 安装包 + 便携版 → release/
npm run dist:dir    # 仅免安装目录（验证用）
```

国内网络建议使用自动镜像脚本：

```bash
node scripts/build-installer.js
```

| 产物 | 路径 |
| --- | --- |
| NSIS 安装包 | `release/桌角小憩-1.0.0-x64.exe` |
| 便携版 | `release/桌角小憩-1.0.0-便携版.exe` |
| 免安装目录 | `release/win-unpacked/` |
| 应用数据 | `%APPDATA%/桌角小憩/data.json` |
| 快照目录 | `%APPDATA%/桌角小憩/snapshots/` |

---

## 六、验证方法

1. `npm install && npm run typecheck` 无错误。
2. `npm run build` 后 `dist/index.html` 与 `dist-electron/main.js` 均存在。
3. `npm run dev` 窗口出现，顶导/侧栏/工作区/状态栏/右下浮卡五区齐全。
4. **主链路**：快速添加任务 → 双击详情改优先级/截止/负荷/进度 → 星标进入今日聚焦（第 4 次提示上限）；新建项目/目标并关联任务。
5. **排期**：任务拖入时间轴 → 拖动时间块 → 拖动底边改时长 → 制造重叠应出现冲突提示。
6. **专注**：开始 → 暂停（计时不增长）→ 继续 → 记录中断 → 完成；统计与最近记录同步变化。
7. **情绪**：浮卡展开 → 点四个心境，观察小熊姿态切换与热力图计数变化；切换低干扰与呼吸节奏；开启白噪音。
8. **数据**：修改后等待状态栏显示"已自动保存"；创建快照 → 改动 → 恢复 → 数据回滚；回收站删除/恢复；JSON/Markdown 导出。
9. **快捷键**：Ctrl/Cmd+K 打开命令面板，方向键 + 回车执行，Esc 关闭；Ctrl+S 立即保存。
10. **安装包**：双击安装包安装，桌面与开始菜单快捷方式可用；关闭窗口后托盘仍在，托盘菜单可唤回。

---

## 七、安装 / 卸载 / 版本更新

- **安装**：双击 NSIS 安装包（per-user，可选目录）；或直接用便携版，无需安装、不写注册表。
- **卸载**：设置 → 应用 → 安装的应用 → 桌角小憩 → 卸载；或开始菜单卸载。卸载默认**保留**用户数据。
- **更新**：修改 `package.json` 的 `version` 与 `electron/storage.ts` 中的 `VERSION` 常量（保持一致），`npm run dist` 生成新包，覆盖安装即可。`data.json` 会自动迁移补齐新增字段。重大升级前建议先创建快照。

---

## 八、常见问题与排查

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| `npm install` 卡在下载 Electron | 网络不通或镜像慢 | 设置 `ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/` 后重试 |
| 打包时报 `icon.ico` 找不到 | 图标未生成 | 运行 `node scripts/generate-icon.js` |
| 安装时 SmartScreen 提示未知发布者 | 未代码签名 | 选择"更多信息 → 仍要运行"；正式发布建议购买签名证书 |
| 打包卡在下载 `winCodeSign` / 反复重试 | 该依赖含 macOS 符号链接，无管理员权限的受限环境无法创建 | 项目已在 `package.json` 将 `win.signAndEditExecutable` 设为 false 规避；有权限的开发机可设回 true |
| Electron/NSIS 下载超时 | GitHub 访问受限 | 使用 `node scripts/build-installer.js` 自动配置国内镜像 |
| 窗口关闭后找不到应用 | 设计为隐藏到托盘 | 点击托盘图标或托盘菜单"显示窗口" |
| 数据没有保存 | 关闭过快，防抖未触发 | 等待状态栏显示"已保存"，或按 Ctrl+S |
| 白噪音没声音 | 浏览器自动播放策略 | 先点击界面任意位置后重新开启；检查系统音量 |
| 高分屏字体模糊 | Windows 缩放非 100% | 右键 exe → 属性 → 兼容性 → 更改高 DPI 设置 |
| 周视图空白 | 未排期 | 在"未排期任务池"拖拽任务到对应日期 |

---

## 九、目录结构

```
desk-corner-rest/
├── package.json               # 依赖、脚本、electron-builder 配置
├── tsconfig*.json             # TS 配置（渲染层 / 主进程）
├── vite.config.ts             # Vite 配置
├── index.html                 # 入口 HTML + CSP
├── VERSION                    # 版本信息
├── LICENSE                    # MIT 许可
├── build/                     # 图标（PNG / ICO）
├── electron/                  # 主进程：窗口、托盘、IPC、存储
├── scripts/                   # 图标生成、清理、镜像打包脚本
└── src/
    ├── main.tsx / App.tsx     # React 入口与应用外壳
    ├── index.css              # 莫兰迪主题与全部样式
    ├── types.ts               # 数据模型
    ├── lib/                   # 工具函数、Web Audio
    ├── store/useStore.ts      # Zustand 状态与业务动作
    ├── components/            # 顶导、侧栏、状态栏、浮卡、精灵、命令面板等
    │   └── RilakkumaSprite.tsx  # 轻松熊陪伴精灵（立体桌宠 + 状态动效）
    ├── assets/bear.png        # 立体桌宠小熊素材（透明背景）
    └── modules/               # 今日 / 任务 / 日程 / 专注 / 归档
```

---

## 十、许可

MIT License · © 2026 轻境工作室。轻松熊形象为课程概念设计与非商业演示用的原创立体桌宠 IP 融合原型角色。
