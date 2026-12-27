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

想在本地下载或部署前先直接体验 **KapitalWerk | WPMS**？

- **官方线上体验地址：** **[https://kapitalwerk.appbyme.workers.dev](https://kapitalwerk.appbyme.workers.dev)**
- 您可以直接在浏览器中注册个人私有账号并登录，自由体验 **仪表盘分析**、**双钱包流水**、**4 步分批建仓计算** 与 **周期性资产/负债调度**。

---

## 实时界面预览与 15 秒演示

<div align="center">
  <img src="./public/vids/kapitalwerk-demo.gif" alt="Open-KapitalWerk | WPMS 15秒界面演示" width="100%" />
</div>

<details open>
<summary><strong>核心界面截图 — 仪表盘、双钱包、投资组合、账户调度与安装向导</strong></summary>
<br />

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/dashboard.png" alt="仪表盘分析" width="100%" /><br />
      <strong>仪表盘（Dashboard）</strong> — 资金分布、净收益与步骤资金占用分析
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/wallet.png" alt="双钱包系统" width="100%" /><br />
      <strong>双钱包（Dual Wallet）</strong> — 资金钱包与投资组合钱包流水账本
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/portfolio.png" alt="投资组合 4 步分批建仓" width="100%" /><br />
      <strong>Portfolio 4 步建仓</strong> — 加权均价与扣费后精确保本价
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/accounts.png" alt="账户与周期调度" width="100%" /><br />
      <strong>账户与调度（Accounts）</strong> — 周期性资产/负债与投资收益实时同步
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/installer-splash.png" alt="Electron 安装器启动画面" width="100%" /><br />
      <strong>安装器启动画面</strong> — KapitalWerk 品牌桌面安装器与 Diamond 加载动画
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/installer-wizard.png" alt="安装向导基础设施选择" width="100%" /><br />
      <strong>安装向导</strong> — 本地工作站（5 步）或 Cloudflare 云端（7 步）部署
    </td>
  </tr>
</table>

</details>

---

## 项目简介

**Open-KapitalWerk | WPMS** 是一款免费、开源、支持私有部署的 **钱包与投资组合管理系统（Wallet & Portfolio Management System）**，将个人现金流记账、双钱包资金划转、周期性资产/负债自动执行，以及规范的多步分批建仓计算整合在同一个工作区中。

您既可以 **100% 本地运行**（自动初始化本地 SQLite/D1 环境并创建桌面快捷启动方式），也可以通过内置可视化安装向导一键部署到 **您自己的 Cloudflare Workers + D1 账号**——**无任何硬编码密钥**，**零开发者遥测数据收集**。

---

## 解决的核心痛点

1. **现金账本与交易投资完全割裂**
   多数投资记录工具不管买股资金从何而来，多数记账工具也无法跟踪仓位分批投入。WPMS 将 **资金钱包（Financial Wallet）**（收入、支出、周期性现金流）与 **投资组合钱包（Portfolio Wallet）**（在途仓位、已实现利润）直接打通。
2. **盲目补仓与忽略手续费/税费损耗**
   告别易出错的手动表格，每笔交易均提供规范的分步买入计划、`Hold` 状态解锁保护、动态加权平均成本，以及同时计入买入与卖出手续费/税费（支持 `%` 比例或固定金额）后的 **精确保本价（Exact Break-Even）**。
3. **遗漏固定收支与历史修改不透明**
   周期性资产（工资、分红、房租收入）和负债（房贷、订阅、账单）按设定日程自动入账/扣款，支持 **提前 8 小时提醒** 与 **执行确认通知**（邮件 + PWA 手机推送），并保留完整的单条编辑审计日志。
4. **多工作区数据混杂与云端 SaaS 隐私顾虑**
   每个工作区独立保存币种、分步权重、费率规则、钱包流水与账户收支；所有数据均受独立用户认证保护，仅存储于 **您的本地设备** 或 **您自己的 Cloudflare D1 数据库** 中。

---

## 核心业务逻辑详解

### 1. 双钱包资金流转机制

<div align="center">
  <img src="./public/Gemini_Generated_Image_d2d014cba474b4f7.png" alt="Dual-Wallet Capital Flow Diagram" width="100%" />
</div>

- **资金钱包（Financial Wallet）：** 您的主现金账本。初始充值、周期性资产入账与负债扣款会自动同步到此余额。
- **投资组合钱包（Portfolio Wallet）：** 专用投资资金池。在给股票/交易分配建仓资金前，必须先从 **资金钱包** 划转资金至 **投资组合钱包**。
- **提取收益：** 从 **投资组合钱包** 提现可用资金时，金额会退回 **资金钱包**，同时自动在 **Accounts -> Assets** 中生成一条对应收益入账记录。

### 2. 多步分批建仓与费率计算引擎

<div align="center">
  <img src="./public/Gemini_Generated_Image_8012166927a8de91.png" alt="Deterministic Trade Math (Per Row)" width="100%" />
</div>

**Portfolio** 页面中的每一行交易都遵循严格确定性数学公式：
- **预设 4 步分批建仓（可自定义）：** 默认资金权重为 `[10%, 20%, 30%, 40%]`，对应从首笔入场价 $P_1$ 回撤 `[0%, -7%, -15%, -25%]` 触发——同时支持无限添加自定义买入与卖出步骤。
- **Hold 状态锁保护：** 只有当交易状态切换为 **`Hold`** 后才允许勾选执行买入步骤，防止误操作占用资金。
- **实时加权均价与精确保本价：** 勾选多个买入步骤时自动计算累计已买资金、持有总股数、加权平均买入价，以及扣除 **买入费用 + 卖出费用**（各工作区可独立配置百分比 `%` 或固定金额）后的真实保本价。
- **安全释放未执行资金：** 卖出、删除或重置未完全成交的交易时，未动用分配资金会安全退回 **投资组合钱包**。

### 3. 周期性现金流调度器与双阶段通知

<div align="center">
  <img src="./public/Gemini_Generated_Image_db7acf866d425c5a.png" alt="Recurring Scheduler & Execution" width="100%" />
</div>

<div align="center">
  <img src="./public/Gemini_Generated_Image_db7acf866d425c5a%20(1).png" alt="Two-Stage Alert & Notification Flow" width="100%" />
</div>

- 浏览器端实时检查，同时在 Cloudflare Workers（`worker/index.ts`）通过每 15 分钟一次的定时任务（`*/15 * * * *`）全天候运行。
- 支持 **每日（Daily）**、**每周（Weekly）**、**每月（Monthly）**、**每半年（6M）**、**每年（Yearly）** 周期及精确日期/时间选择。
- 为资产或负债开启通知后，将触发 **两次提醒**：
  1. **提前 8 小时预告提醒**（即将入账 / 扣款前）。
  2. **执行完成确认通知**（入账 / 扣款完成后）——通过 **Brevo / Mailjet** 定制品牌 HTML 邮件与 **VAPID Web Push** 手机推送送达（即使已安装的 PWA 应用处于关闭状态也能收到）。

### 4. 用户认证与工作区完全隔离

<div align="center">
  <img src="./public/Gemini_Generated_Image_576112afc674e92c.png" alt="Authentication & Workspace Isolation" width="100%" />
</div>

- 基于独立账号系统（`0002_auth_users.sql`），采用 **PBKDF2 密码哈希** 与 `HttpOnly` 会话 Cookie（`kw_session`）。
- 同一用户可创建多个互不干扰的 **工作区（Workspaces）**，独立设置货币符号（`$`、`₹`、`€`、`£`、`¥`）、分步比例、费率模式、双钱包流水、账户条目和交易表。

---

## 页面与功能概览

| 页面 | 核心用途与功能亮点 |
| :--- | :--- |
| **安装向导（Setup Wizard）** | 自适应引导流程（**基础设施选择**：本地 5 步 / Cloudflare 云端 7 步），包含致谢、协议与隐私政策折叠面板、邮件与推送配置，并在同窗口内逐项打勾执行本地配置或 Cloudflare Workers + D1 自动部署。 |
| **登录与引导（Auth & Onboarding）** | 私有化 `创建账号` / `登录` 页面，新用户引导分步创建首个工作区（名称、图标、币种及可选初始资金钱包余额）。 |
| **仪表盘（Dashboard）** | 核心 KPI 概览卡片、**累计净利润** 面积图、**各交易已实现盈亏** 柱状图，以及 `Hold` 交易的 **买入步骤资金占用分布** 图表。 |
| **钱包（Wallet）** | **资金钱包** 与 **投资组合钱包** 双子标签页，支持金额隐私遮罩切换（`•`）、快速充值（`+`）、资金划转、收益提现，以及带编辑与历史记录抽屉的完整账本流水。 |
| **账户（Accounts）** | 管理周期性/一次性 **资产（Assets）** 与 **负债（Liabilities）**，展示从 Portfolio 实时同步的 **投资收益卡片**，支持滑动切换统计周期（All / Daily / Weekly / Monthly / 6M / Yearly）、开启提醒及查看编辑历史（`i`）。 |
| **投资组合（Portfolio）** | 结构化交易管理表，支持状态管理、展开式分步买/卖面板、自定义步骤插入、实时均价与保本价指标及公式说明开关。 |
| **设置（Settings）** | 自定义工作区名称、图标、币种、4 步仓位权重及按比例/固定金额税费；个人资料管理（修改昵称、邮箱、密码）；长按退出登录；支持按模块多选清空数据或永久注销账号。 |

---

## 快速开始

### 环境准备
- [Node.js](https://nodejs.org/)（推荐 v18+）及 `npm`

### 运行交互式安装程序

#### Windows（推荐 — 独立 `.exe` 安装包）
1. 前往 **[GitHub Releases](../../releases/latest)** 直接下载 **`Open-KapitalWerk-WPMS-Setup.exe`**。
2. 双击运行 **`Open-KapitalWerk-WPMS-Setup.exe`**，直接在定制 KapitalWerk 安装窗口中完成全部引导与部署（无需终端命令）：
   - 选择 **安装目录** 与源码获取方式（内置打包的 **离线完整安装包**，或在线 **`git clone`**）。
   - 直接在向导首步选择内置部署模式：**本地工作站（5 步，`localhost:8787` + 桌面快捷方式）** 或 **Cloudflare 云端架构（7 步，`*.workers.dev` + D1）**。

#### macOS / Linux（源码运行）
```bash
npm install
npm run dev -- --open
```

安装向导将在 Windows `.exe` 窗口中（或 macOS/Linux 浏览器 `http://localhost:5173/` 中）自动启动并引导您完成：
1. **选择基础设施** — 选择 **本地工作站（5 步）**（无需云账号）或 **Cloudflare 云端架构（7 步）**。
2. **致谢与协议条款** — 展示 **appByme Developers** 致谢信息（[支持我们](https://apps-by-me.netlify.app/cookie)）及可折叠展开的 MIT 开源协议、免责声明与零遥测隐私政策。
3. **邮件与推送配置（可选）** — 选填 Brevo / Mailjet 与 Web Push 参数，也可直接跳过（未配置邮件服务商时，页面与弹窗会明确提示仅触发浏览器/PWA 推送，不发送邮件）。
4. **一键本地初始化或 Cloudflare 云端发布** —
   - **本地模式：** 自动构建前端资源、执行本地 SQLite/D1 迁移、创建桌面 **KapitalWerk WPMS** 双击快捷方式、注册 Windows 已安装应用列表，并启动 `http://localhost:8787`。
   - **Cloudflare 模式：** 自动部署 Worker、创建/绑定并迁移远程 D1 数据库、上传环境变量密钥，并打开您的线上 `*.workers.dev` 网址。

---

## 技术栈与项目结构

- **前端框架：** React 19、TypeScript、Tailwind CSS v4、Vite、Recharts、Hugeicons
- **后端 / 边缘计算：** Cloudflare Workers（`worker/index.ts`）+ Cloudflare D1（`migrations/0001`–`0004`）
- **PWA 支持：** Service Worker（`public/sw.js`）、Web App Manifest（`public/manifest.webmanifest`）、iOS/Android 添加到主屏幕提示
- **桌面安装器与本地引擎：** Electron 安装器（`installer/`）+ Vite 中间件（`scripts/setup-engine.mjs`）

```text
Open-Kapitalwerk-WPMS/
├── migrations/                  # Cloudflare D1 数据库结构迁移 SQL
├── installer/                   # Windows 独立 Electron 安装器源码与打包脚本
├── public/                      # 品牌 Logo、流程图、PWA 图标与 Service Worker
├── scripts/setup-engine.mjs     # 本地与 Cloudflare Workers/D1 自动化安装引擎
├── src/
│   ├── components/              # Dashboard、Wallet、Accounts、Portfolio、Settings、安装向导
│   ├── context/                 # PmsContext、RightPanelContext、DialogContext、ToastContext
│   └── utils/                   # 交易计算公式、周期调度器、浏览器通知
├── worker/index.ts              # 用户鉴权、D1 数据同步、Web Push 与定时邮件调度
├── Setup-KapitalWerk.bat        # Windows 源码安装启动脚本
├── Uninstall-KapitalWerk.bat    # Windows 本地卸载与重置清理脚本
└── LICENSE                      # MIT 开源许可证
```

---

## 卸载、重置与数据清理

1. **移除 Windows 本地安装与桌面快捷方式**
   - 在 **Windows 设置 → 应用 → 安装的应用** 中找到 **Open-KapitalWerk | WPMS → 卸载**，**或**
   - 直接双击项目目录中的 **`Uninstall-KapitalWerk.bat`**。
   - 卸载程序将停止 `8787` 端口本地服务、移除桌面快捷方式（`KapitalWerk WPMS.lnk`）、清理 `.wrangler/` 本地数据库与配置文件并注销系统应用条目。之后您可直接删除所在文件夹。
2. **应用内清空数据或注销账号**
   - 前往 **设置（Settings）→ Clear Data** 按标签页重置数据，或在 **User Profile** 中点击永久注销账号。
3. **移除 Cloudflare 云端部署**
   - 在 Cloudflare 控制台或 CLI 执行 `npx wrangler delete` 与 `npx wrangler d1 delete kapitalwerk-pms-db` 删除 Worker 与 D1 数据库。

---

## 安全与隐私说明

- **绝不提交敏感配置：** `.dev.vars`、`.setup-secrets.json`、`.setup-state.json` 与 `start-local.bat` 均已通过 [.gitignore](./.gitignore) 忽略。
- **零遥测收集：** 所有交易记录、账户余额、API 密钥和密码哈希均完全保留在您自己的本地环境或 Cloudflare 账号内。

---

## 致谢与支持

由 **appByme Developers** 开发并开源维护。

如果 Open-KapitalWerk | WPMS 对您的投资规划与资金管理有所帮助，欢迎支持我们的持续开发：
- **[支持 appByme Developers](https://apps-by-me.netlify.app/cookie)**

---

## 致谢与特别鸣谢 (Shoutout & Special Thanks)

<table width="100%">
  <tr>
    <td width="75%" valign="middle">
      <h3>由 Google、Antigravity IDE 与 Gemini（Helium &amp; Hydrogen）强力驱动</h3>
      <p>
        向 <strong>Google</strong>、<strong>Antigravity</strong> 与 <strong>Gemini</strong> 致以诚挚谢意，感谢它们对 <strong>Open-KapitalWerk | WPMS</strong> 构建全流程的无缝支持——在<strong>手工编写核心代码（raw hand-coding）</strong>的同时，使用 <strong>Antigravity</strong> 作为主力 <strong>IDE 与编程智能体（Coding Agent）</strong>进行<strong>架构头脑风暴、日常开发与端到端测试</strong>，并由运行在 <strong>High–ExtraHigh</strong> 推理等级的 <strong>Helium</strong> 与 <strong>Hydrogen</strong> 模型提供强力赋能。
      </p>
      <ul>
        <li><strong>Antigravity（IDE 与编程智能体）</strong> — 协同手工代码完成架构头脑风暴、全栈开发迭代、自动化浏览器界面测试、边缘调试与桌面安装器构建</li>
        <li><strong>Gemini（Helium &amp; Hydrogen — High 至 ExtraHigh）</strong> — 辅助工程研发、保本与分步加仓公式校验、多语言本地化及持续问题排查</li>
        <li><strong>Google</strong> — 云端与 Web 平台生态、PWA 标准及 AI 开发者基础设施支持</li>
      </ul>
    </td>
    <td width="25%" align="center" valign="middle">
      <p align="center">
        <img src="./public/shoutouts/google-circle.png" alt="Google" width="68" />
        &nbsp;
        <img src="./public/shoutouts/antigravity-circle.png" alt="Antigravity" width="68" />
        <br /><br />
        <img src="./public/shoutouts/gemini-circle.png" alt="Gemini" width="68" />
      </p>
      <sub><b>Google &bull; Antigravity &bull; Gemini</b></sub>
    </td>
  </tr>
</table>

---

## 开源协议

本项目基于 **[MIT License](./LICENSE)** 开源发布 — Copyright (c) 2026 appByme Developers.
