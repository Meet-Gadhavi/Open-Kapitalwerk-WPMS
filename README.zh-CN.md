<div align="center">

<img src="./public/Gemini_Generated_Image_02df2dc913f74372.png" alt="Open-KapitalWerk | WPMS Banner" width="100%" />

# Open-KapitalWerk | WPMS

由 **appByme Developers** 开源的 **钱包与投资组合管理系统（WPMS）**

[![License: MIT](https://img.shields.io/badge/License-MIT-5628D9.svg)](./LICENSE)
[![Live App](https://img.shields.io/badge/在线体验-立即试用-5628D9?logo=cloudflare&logoColor=white)](https://kapitalwerk.appbyme.workers.dev)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0f172a)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Cloudflare Workers + D1](https://img.shields.io/badge/Cloudflare-Workers_%2B_D1-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-10B981)](#技术栈与项目结构)

`license: MIT` · `零遥测` · `支持自托管` · `本地优先或 Cloudflare` · `react` · `typescript` · `cloudflare-d1`

<p>
  <a href="./README.md">English</a> | <strong>简体中文</strong> | <a href="./README.de.md">Deutsch</a>
</p>

</div>

---

## 在线体验托管版本（Live Preview）

想在下载或自己部署前先试试看 **KapitalWerk | WPMS** 吗？

- **在线体验地址：** **[https://kapitalwerk.appbyme.workers.dev](https://kapitalwerk.appbyme.workers.dev)**
- 直接在浏览器注册账号登录，就能体验 **仪表盘数据**、**双钱包流水**、**4 步分批建仓** 和 **周期性收支提醒**。

---

## 实时界面预览与 15 秒演示

<div align="center">
  <img src="./public/vids/kapitalwerk-demo.gif" alt="Open-KapitalWerk | WPMS 15秒界面演示" width="100%" />
</div>

<details open>
<summary><strong>核心界面截图：仪表盘、双钱包、投资组合、账户调度与安装向导</strong></summary>
<br />

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/3.dashboard.png" alt="仪表盘分析" width="100%" /><br />
      <strong>仪表盘（Dashboard）</strong>：资金分布、净收益与仓位步骤统计
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/4.wallet.png" alt="双钱包系统" width="100%" /><br />
      <strong>双钱包（Dual Wallet）</strong>：资金钱包与投资组合钱包明细账本
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/6.portfolio.png" alt="投资组合 4 步分批建仓" width="100%" /><br />
      <strong>Portfolio 4 步建仓</strong>：实时加权均价与扣费后保本价
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/5.accounts.png" alt="账户与周期调度" width="100%" /><br />
      <strong>账户与调度（Accounts）</strong>：周期性收支记录与投资收益同步
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/1.installer-splash.png" alt="Electron 安装器启动画面" width="100%" /><br />
      <strong>安装器启动画面</strong>：KapitalWerk 桌面安装器与加载动画
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/2.installer-wizard.png" alt="安装向导基础设施选择" width="100%" /><br />
      <strong>安装向导</strong>：本地运行（5 步）或 Cloudflare 云端（7 步）
    </td>
  </tr>
</table>

</details>

---

## 项目简介

**Open-KapitalWerk | WPMS** 是一款免费开源、可以自己部署的 **钱包与投资组合管理系统（Wallet & Portfolio Management System）**，把日常记账、双钱包资金划转、固定周期收支提醒以及分批买卖股票仓位管理放在同一个工具里。

你可以 **100% 在本地电脑运行**（自动建好本地 SQLite/D1 数据库和桌面快捷方式），也可以直接用内置安装向导免费部署到 **你自己的 Cloudflare Workers + D1 账号**。代码里没有任何写死的密钥，也不会收集任何使用数据。

---

## 它能解决什么问题

1. **记账软件和股票表格各管各的**
   平时记账软件不管你买股票花了多少钱，炒股表格又不管资金来源和日常开支。WPMS 把 **资金钱包（Financial Wallet）**（工资、日常开销、固定账单）和 **投资组合钱包（Portfolio Wallet）**（炒股资金和已落袋收益）连在了一起。
2. **手动算补仓和忘记算手续费**
   不用再自己在 Excel 里反复凑公式。每只股票都可以设好分批买入比例，只有状态改成 `Hold` 才能勾选买入步骤，系统会自动算出持仓均价和计入买卖手续费（按 `%` 或固定金额）后的 **真实保本价**。
3. **忘记固定账单和搞不清钱怎么改的**
   房租、工资、定投、分期或订阅账单可以按时间自动入账/扣款，并在执行前 **提前 8 小时提醒**、执行后 **发送确认通知**（邮件 + 手机 PWA 推送），每条记录的修改历史也都会留底。
4. **多个账本混在一起或担心云端隐私**
   每个工作区（Workspace）各自独立保存币种、建仓比例、手续费、钱包流水和股票表，所有数据都只存在 **你自己的电脑** 或 **你自己的 Cloudflare D1 数据库** 里。

---

## 核心功能是怎么工作的

### 1. 双钱包资金流转

<div align="center">
  <img src="./public/Gemini_Generated_Image_d2d014cba474b4f7.png" alt="Dual-Wallet Capital Flow Diagram" width="100%" />
</div>

- **资金钱包（Financial Wallet）：** 平时存放现金的钱包。充值、固定收入到账和支出扣款都会直接更新这个余额。
- **投资组合钱包（Portfolio Wallet）：** 专门用来买卖股票的资金池。给某笔交易分配资金前，需要先从 **资金钱包** 转一笔钱到 **投资组合钱包**。
- **提取收益：** 从 **投资组合钱包** 把现金提出来时，钱会回到 **资金钱包**，同时自动在 **Accounts -> Assets** 记下一笔到账记录。

### 2. 分批建仓与手续费计算

<div align="center">
  <img src="./public/Gemini_Generated_Image_8012166927a8de91.png" alt="Trade Math Per Row" width="100%" />
</div>

**Portfolio** 里的每一行交易都会自动算好这些数据：
- **预设 4 步建仓（可自己改）：** 默认按 `[10%, 20%, 30%, 40%]` 的资金比例，在相对入场价 $P_1$ 下跌 `[0%, -7%, -15%, -25%]` 时分批买入，也支持自己无限加减买入和卖出步骤。
- **Hold 状态锁：** 只有把状态切到 **`Hold`**，买入步骤才能勾选，避免不小心误点占用资金。
- **实时均价与保本价：** 勾选买入步骤后，立刻算出总共投入了多少资金、买了多少股、加权平均成本，以及扣掉 **买入和卖出手续费** 之后的保本卖出价。
- **取消或卖出退回资金：** 卖出、删除或重置交易时，没用完的分配资金会自动退回 **投资组合钱包**。

### 3. 定时收支与双阶段提醒

<div align="center">
  <img src="./public/Gemini_Generated_Image_db7acf866d425c5a.png" alt="Recurring Scheduler & Execution" width="100%" />
</div>

<div align="center">
  <img src="./public/Gemini_Generated_Image_db7acf866d425c5a%20(1).png" alt="Two-Stage Alert & Notification Flow" width="100%" />
</div>

- 打开网页时会在本地自动检查，部署到 Cloudflare Workers（`worker/index.ts`）后每 15 分钟（`*/15 * * * *`）会在后台跑一次定时检查。
- 支持 **每天（Daily）**、**每周（Weekly）**、**每月（Monthly）**、**每半年（6M）**、**每年（Yearly）** 周期，也能精确选日期和时间。
- 给某条收入或支出打开提醒后，会发 **两次通知**：
  1. **提前 8 小时提醒**（即将入账或扣款）。
  2. **到账/扣款确认**，通过 **Brevo / Mailjet** 发品牌 HTML 邮件，或通过 **VAPID Web Push** 发手机推送（就算 PWA 在手机后台关着也能收到）。

### 4. 账号登录与多工作区隔离

<div align="center">
  <img src="./public/Gemini_Generated_Image_576112afc674e92c.png" alt="Authentication & Workspace Isolation" width="100%" />
</div>

- 独立用户表（`0002_auth_users.sql`），密码用 **PBKDF2** 加密存储，登录态用 `HttpOnly` Cookie（`kw_session`）保存。
- 同一个账号下可以建好几个完全独立的工作区（Workspaces），各自设置货币符号（`$`、`₹`、`€`、`£`、`¥`）、分步比例、费率规则、钱包、收支和交易表。

---

## 页面功能说明

| 页面 | 主要功能 |
| :--- | :--- |
| **安装向导（Setup Wizard）** | 首次打开引导选择部署方式（本地 5 步 / Cloudflare 云端 7 步），查看致谢与协议，选填邮件和推送密钥，然后自动完成本地配置或 Cloudflare Workers + D1 部署。 |
| **登录与引导（Auth & Onboarding）** | 私有账号注册和登录页，新用户登录后分步创建第一个工作区（名称、图标、币种、初始资金余额）。 |
| **仪表盘（Dashboard）** | 顶部汇总卡片、**累计净利润** 曲线图、**单笔已实现盈亏** 柱状图，以及 `Hold` 状态交易的 **买入步骤资金占用** 分布图。 |
| **钱包（Wallet）** | 分成 **资金钱包** 和 **投资组合钱包** 两个标签页，带金额隐藏开关（`•`）、快速存入（`+`）、资金互转、提现，以及支持筛选、修改和查看历史记录的流水表。 |
| **账户（Accounts）** | 管理周期性和单次的 **收入（Assets）** 与 **支出（Liabilities）**，顶部同步显示来自 Portfolio 的 **投资收益**，支持按 All / Daily / Weekly / Monthly / 6M / Yearly 切换查看，支持开启通知和查看每条修改记录（`i`）。 |
| **投资组合（Portfolio）** | 股票/交易记录主表，带状态切换、展开式买/卖步骤面板、自定义步骤、均价与保本价计算，以及公式说明开关。 |
| **设置（Settings）** | 修改工作区名称、图标、币种、4 步比例和买卖手续费；修改用户名、邮箱、密码；长按退出登录；支持按页面多选清空数据或永久注销账号。 |

---

## 快速开始

### 环境要求
- [Node.js](https://nodejs.org/)（建议 v18+）和 `npm`

### 运行安装程序

#### Windows（推荐：直接用独立 `.exe` 安装包）
1. 去 **[GitHub Releases](../../releases/latest)** 下载 **`Open-KapitalWerk-WPMS-Setup.exe`**。
2. 双击打开 **`Open-KapitalWerk-WPMS-Setup.exe`**，全程在图形界面里点几下就能装完，不需要自己敲命令行：
   - 选择 **安装目录** 和代码来源（直接用 `.exe` 内置的 **离线完整包**，或者从 **GitHub 拉取**）。
   - 直接在安装向导里选好方式：**本地工作站（5 步，`localhost:8787` + 桌面快捷方式）** 或 **Cloudflare 云端部署（7 步，`*.workers.dev` + D1）**。

#### macOS / Linux（源码启动）
```bash
npm install
npm run dev -- --open
```

安装向导会在 Windows `.exe` 窗口（或 macOS/Linux 的 `http://localhost:5173/`）里一步步带你完成：
1. **选择运行方式：** **本地工作站（5 步）**（不用任何云账号）或 **Cloudflare 云端（7 步）**。
2. **致谢与协议条款：** 展示 **appByme Developers** 致谢链接（[支持我们](https://apps-by-me.netlify.app/cookie)）和可折叠的 MIT 协议、免责声明与零遥测隐私说明。
3. **邮件与推送设置（可选）：** 可选填 Brevo / Mailjet 和 Web Push 参数，也可以直接跳过（跳过后软件会提示只发浏览器/PWA 通知，不发邮件）。
4. **一键本地初始化或 Cloudflare 部署：**
   - **本地模式：** 构建静态文件、执行本地 SQLite/D1 建表迁移、在桌面生成 **KapitalWerk WPMS** 快捷方式、写入 Windows 已安装应用列表，并启动 `http://localhost:8787`。
   - **Cloudflare 模式：** 自动部署 Worker、创建并初始化远程 D1 数据库、上传密钥，并打开你的线上 `*.workers.dev` 网址。

---

## 技术栈与项目结构

- **前端：** React 19、TypeScript、Tailwind CSS v4、Vite、Recharts、Hugeicons
- **后端与数据库：** Cloudflare Workers（`worker/index.ts`）+ Cloudflare D1（`migrations/0001` 到 `0004`）
- **PWA：** Service Worker（`public/sw.js`）、Web App Manifest（`public/manifest.webmanifest`）、iOS/Android 添加到主屏幕引导
- **桌面安装器与本地脚本：** Electron 安装器（`installer/`）+ Vite 本地服务中间件（`scripts/setup-engine.mjs`）

```text
Open-Kapitalwerk-WPMS/
├── migrations/                  # Cloudflare D1 建表 SQL 文件
├── installer/                   # Windows 独立 Electron 安装器源码与打包脚本
├── public/                      # Logo、流程图、PWA 图标与 Service Worker
├── scripts/setup-engine.mjs     # 本地和 Cloudflare Workers/D1 自动安装脚本
├── src/
│   ├── components/              # Dashboard、Wallet、Accounts、Portfolio、Settings、安装向导
│   ├── context/                 # PmsContext、RightPanelContext、DialogContext、ToastContext
│   └── utils/                   # 仓位公式、调度逻辑、通知工具
├── worker/index.ts              # 账号鉴权、D1 同步、Web Push 与定时邮件任务
├── Setup-KapitalWerk.bat        # Windows 源码安装启动脚本
├── Uninstall-KapitalWerk.bat    # Windows 本地卸载与清理脚本
└── LICENSE                      # MIT 开源许可证
```

---

## 卸载、重置与清理数据

1. **卸载 Windows 本地版与桌面快捷方式**
   - 打开 **Windows 设置 -> 应用 -> 安装的应用**，找到 **Open-KapitalWerk | WPMS -> 卸载**，或者
   - 直接双击项目里的 **`Uninstall-KapitalWerk.bat`**。
   - 这样会停掉 `8787` 端口本地服务、删掉桌面快捷方式（`KapitalWerk WPMS.lnk`）、清掉 `.wrangler/` 本地数据库和配置脚本，并移除系统已安装应用记录，之后直接删掉文件夹即可。
2. **在网页内清空数据或注销账号**
   - 到 **Settings -> Clear Data** 按标签页清空或重置工作区，或在 **User Profile** 里永久删除账号。
3. **删除 Cloudflare 云端资源**
   - 在 Cloudflare 控制台或终端运行 `npx wrangler delete` 和 `npx wrangler d1 delete kapitalwerk-pms-db` 删掉 Worker 与 D1 数据库。

---

## 安全与隐私说明

- **不提交密钥：** `.dev.vars`、`.setup-secrets.json`、`.setup-state.json` 和 `start-local.bat` 都已经在 [.gitignore](./.gitignore) 里屏蔽了。
- **不收集数据：** 所有账本记录、API 密钥和密码都只保存在你自己的本地环境或 Cloudflare 账号中。

---

## 致谢与支持

由 **appByme Developers** 开发并开源维护。

如果 Open-KapitalWerk | WPMS 帮到你管理资金和投资仓位，欢迎支持我们继续更新：
- **[支持 appByme Developers](https://apps-by-me.netlify.app/cookie)**

---

## 致谢与特别鸣谢 (Shoutout & Special Thanks)

<table width="100%">
  <tr>
    <td width="75%" valign="middle">
      <h3>感谢 Google、Antigravity IDE、Gemini（Helium &amp; Hydrogen）与 Cloudflare</h3>
      <p>
        非常感谢 <strong>Google</strong>、<strong>Antigravity</strong>、<strong>Gemini</strong> 和 <strong>Cloudflare</strong> 让 <strong>Open-KapitalWerk | WPMS</strong> 得以顺利完成。整个项目是我们通过 <strong>手工编写代码（raw hand-coding）</strong>，配合 <strong>Antigravity</strong> 作为 <strong>IDE 与编程智能体（Coding Agent）</strong> 来做 <strong>想法碰撞、功能开发和全面测试</strong> 一起打磨出来的，背后主要使用了运行在 <strong>High 到 ExtraHigh</strong> 模式的 <strong>Helium</strong> 和 <strong>Hydrogen</strong> 模型。同时特别感谢 <strong>Cloudflare（Free Tier 免费套餐）</strong> 提供的 <strong>免费 Workers 托管和免费 D1 数据库</strong>，让每个人都能零成本自建这套系统。
      </p>
      <ul>
        <li><strong>Antigravity（IDE 与编程智能体）：</strong> 和手写代码配合一起梳理方案、写功能、做浏览器真机测试、修 Bug，并打包 Electron 安装器。</li>
        <li><strong>Gemini（Helium &amp; Hydrogen，High / ExtraHigh 模式）：</strong> 帮忙核对仓位和保本算法、排查边界问题，并完成多语言文档翻译。</li>
        <li><strong>Cloudflare（Free Tier 免费托管与数据库）：</strong> 通过 Cloudflare Workers 与 Cloudflare D1 SQL 数据库的 Free Tier 免费套餐，支撑整套在线服务的零成本托管。</li>
        <li><strong>Google：</strong> 提供了好用的 Web 能力、PWA 标准以及整套 AI 开发工具支持。</li>
      </ul>
    </td>
    <td width="25%" align="center" valign="middle">
      <p align="center">
        <img src="./public/shoutouts/google-circle.png" alt="Google" width="68" />
        &nbsp;
        <img src="./public/shoutouts/antigravity-circle.png" alt="Antigravity" width="68" />
        <br /><br />
        <img src="./public/shoutouts/gemini-circle.png" alt="Gemini" width="68" />
        &nbsp;
        <img src="./public/shoutouts/cloudflare-circle.png" alt="Cloudflare" width="68" />
      </p>
      <sub><b>Google &bull; Antigravity &bull; Gemini &bull; Cloudflare</b></sub>
    </td>
  </tr>
</table>

---

## 开源协议

基于 **[MIT License](./LICENSE)** 开源发布 (Copyright 2026 appByme Developers)。
