# 「安诺兑」部署与上线指南

> **当前主线上入口（GitHub Pages + Supabase）**：`https://henanmaosf.github.io/shiwuji/`  
> **旧腾讯云入口（已设为自动跳转过渡页）**：`https://slight-parakeet-d8f9r87y3a5112b6-1301471784.tcloudbaseapp.com/annuodui/`

## 0. 当前主部署方式（推荐）
1. **业务主站（GitHub Pages）**：修改根目录 `index.html` 后，同步覆盖 `dist/index.html` 并推送至 GitHub `main` 分支，GitHub Pages 将在约 30–60 秒内自动发布至 `https://henanmaosf.github.io/shiwuji/`。
   ```powershell
   Copy-Item index.html dist\index.html -Force
   git add -A
   git commit -m "更新说明"
   git push
   ```
2. **旧腾讯云自动跳转过渡页（`tcb_redirect/index.html`）**：原腾讯云静态托管路径 `annuodui` 已改为独立的自动跳转过渡页（保留原有 URL 查询参数与 hash 并自动跳转至新主页，附带手动兜底按钮）。如需更新跳转页：
   ```powershell
   tcb hosting deploy tcb_redirect annuodui -e slight-parakeet-d8f9r87y3a5112b6
   ```

---

## 0.1 架构迁移记录（2026-12-23：腾讯云 CloudBase → GitHub Pages + Supabase）

### 一、迁移原因
1. **托管与数据库成本/额度受限**：原腾讯云开发（CloudBase）免费套餐/配额到期后，环境 `slight-parakeet-d8f9r87y3a5112b6` 进入隔离状态（线上访问直接返回 `HTTP 402 ENV_ISOLATED`），导致试用期业务中断且续费成本偏高。
2. **运维链路偏重**：原方案依赖 CloudBase 前端 SDK、匿名登录、文档型数据库权限规则、V2 云函数（`annuodui-db`）及 OPA 网关策略，排障与跨设备写入维护成本较高。
3. **追求永久免费、极简免运维**：切换为 **GitHub Pages（静态前端托管） + Supabase 免费版（PostgreSQL + PostgREST API）**，零构建依赖、推送即上线、前端直连 REST 接口，大幅降低长期运营成本与故障面。

### 二、迁移路径（旧架构 → 新架构）

| 层级 | 迁移前（CloudBase） | 迁移后（GitHub Pages + Supabase） |
| :--- | :--- | :--- |
| **前端静态托管** | `https://slight-parakeet-d8f9r87y3a5112b6-1301471784.tcloudbaseapp.com/annuodui/` | `https://henanmaosf.github.io/shiwuji/`（GitHub `main` 分支 `/` 自动构建） |
| **后端数据库** | CloudBase 文档型数据库（`flea_items` / `flea_wants` / `flea_escrow`）+ 云函数 `annuodui-db` | Supabase PostgreSQL（`https://gvslnpirunqooupmgiuz.supabase.co`），同名 3 张表统一采用 `(id text primary key, data jsonb, created_at bigint)` |
| **前端通信方式** | `cloudbase.full.js` SDK + 匿名登录 + 降级调用云函数 | 原生 `fetch` 直连 Supabase PostgREST（`/rest/v1/{table}`），携带 Publishable Key（`apikey` 请求头） |
| **旧入口兼容** | 原业务页直接挂在 `/annuodui/` | 独立 `tcb_redirect/index.html` 部署至原 `/annuodui/`，保留 `location.search + location.hash` 自动跳转至新主页 |
| **推广物料与文档** | 指向旧 CloudBase 链接与旧二维码 | 全部切换为新 GitHub Pages 链接、重绘 `800×800` 高清二维码并无损替换两张海报右下角二维码 |

### 三、迁移过程（实操记录）
1. **数据库层切换（提交 `6900e94`）**：
   - 在 Supabase 新建 `flea_items`、`flea_wants`、`flea_escrow` 三张 JSONB 表，保留与原业务对象一致的数据模型；
   - 改造根目录 `index.html`（并同步 `dist/index.html`），引入 `SUPABASE_CONFIG`，将读写、查询、状态更新、库存调整及流水记录全面切换至 Supabase PostgREST API，去除对 CloudBase SDK 与云函数的强依赖。
2. **旧入口跳转页制作与部署（提交 `ef69cb2`）**：
   - 新建独立目录 `tcb_redirect/index.html`（不改动业务 `index.html` 与 `dist/index.html`），集成 `location.replace`（保留查询参数与 hash）、`<meta http-equiv="refresh">` 及移动端「点击立即进入安诺兑」兜底按钮；
   - 执行 `tcb hosting deploy tcb_redirect annuodui -e slight-parakeet-d8f9r87y3a5112b6` 完成上传（注：当前原 CloudBase 环境因隔离返回 `402 ENV_ISOLATED`，若后续解封可立即自动生效；未解封前统一以新链接/新二维码分发）。
3. **二维码、海报与文档同步更新（提交 `ef69cb2`）**：
   - 用 `https://henanmaosf.github.io/shiwuji/` 重新生成高清 `posters/安诺兑_正式访问二维码.png`，并精准替换招商海报与用户使用指南海报中的旧二维码区域；
   - 同步更新 `安诺兑_招商与用户推广手册.md`、`项目运营与运维手册.md`、`DEPLOY.md`、`HANDOFF.md`，并在公开仓库前清除文档中的明文管理员口令。
4. **GitHub Pages 开通与线上验收**：
   - 将仓库 `henanmaosf/shiwuji` 由 Private 切换为 Public（满足 GitHub 免费账号开启 Pages 条件）；
   - 开启 GitHub Pages（Source：`main` 分支 `/`，强制 HTTPS），等待 `pages-build-deployment` 构建与部署完成；
   - 线上实测 `https://henanmaosf.github.io/shiwuji/` 返回 `HTTP 200`，完整加载「安诺兑」主应用并正常连通 Supabase。

---

## 历史参考：原腾讯云开发 CloudBase 上线指南

以下内容为早期腾讯云开发（CloudBase）全量托管方案的历史配置参考，仅在需要恢复或维护旧 CloudBase 环境时查阅。

## 1. 上线前配置 CloudBase 环境 ID
打开 [index.html](file:///f:/myAiPrj/shiwuji/index.html)，找到文件底部 `<script>` 中的 `CLOUDBASE_CONFIG`：

```javascript
const CLOUDBASE_CONFIG = {
  envId: '你的云开发环境ID', // 例如：'annuodui-xxxx'
  itemsCollection: 'flea_items',
  wantsCollection: 'flea_wants',
  escrowCollection: 'flea_escrow'
};
```

保存后，将 `index.html` 复制覆盖到 `dist\index.html`（保持 `dist\` 目录干净，仅含 `index.html` 与 `cloudbase.full.js`）。

## 2. CloudBase 控制台 3 项必查配置
1. **身份认证 → 登录方式**：开启 **匿名登录**。
2. **文档型数据库 → 新建 3 个集合**（PostgreSQL + pgdoc 环境统一保持 **「读取全部数据，修改本人数据」** 即可）：
   - `flea_items`（商品集合）
   - `flea_wants`（买家「我想要」意向集合）
   - `flea_escrow`（委托收款 48h 担保结算单集合）
3. **云函数 V2 → 创建与配置 `annuodui-db`**（源码在 `functions/annuodui-db/`，用于跨设备/重新登录后编辑商品、调库存、删除与担保单核账写入）：
   - **首次创建（避坑）**：因 CloudBase CLI 3.10.1 首次创建云函数 V2 存在已知报错，建议在控制台「云函数 / 托管」→「新建云函数」→「通过模板创建」→「Node.js Hello World」→ 函数名填 `annuodui-db`（运行时 `Nodejs24.11`）先建好空函数；
   - **绑定服务端 API Key**：在「环境管理 → API Key 配置 → **服务端 API Key**」创建一把 API Key；再进入 `annuodui-db` 的「配置 → 环境变量」打开 **「API Key 设置」**，填入该 Key 并保存（自动注入 `CLOUDBASE_APIKEY`）；
   - **上传代码与依赖**（Node.js 24 需本地安装 `@cloudbase/node-sdk` 4.x 后随包上传）：
     ```powershell
     cd functions\annuodui-db
     npm install --omit=dev
     cd ..\..
     tcb fn code update annuodui-db --dir functions/annuodui-db -e slight-parakeet-d8f9r87y3a5112b6
     ```
   - **配置 OPA 网关放行策略**（PG 环境默认拦截匿名用户调用云函数，需放行 `annuodui-db`）：
     ```powershell
     tcb gateway policy set -f functions/annuodui-db/gateway-policy.rego --yes -e slight-parakeet-d8f9r87y3a5112b6
     ```
   - **连通验证**：
     ```powershell
     tcb fn invoke annuodui-db -e slight-parakeet-d8f9r87y3a5112b6 --params '{\"action\":\"ping\"}'
     ```
3. **环境设置 → 安全配置 → Web 安全域名**：确认托管域名在列。

## 3. 首次部署与后续更新
- **首次部署**：CloudBase 控制台 → **静态网站托管 → 本地项目上传** → 文件类型选 **文件夹**，上传 `f:\myAiPrj\shiwuji\dist\` → 填英文项目名（如 `shiwuji`）→ 框架选「其他」、构建命令留空、输出目录填 `.` 或留空 → 点击 **立即部署**。
- **后续修改（3 步法）**：
  1. 点进已有静态网站应用详情（不要点新建项目）；
  2. 点右上角 **「更新服务」**，重新上传整个 `dist\` 文件夹并滚到最底部确认；
  3. 切到 **「部署版本」** 等最新版本号变绿「成功」后，微信内点右上角 `···` →「刷新」即可。
- **注意**：微信内请直接打开 **HTTPS 线上链接**，不要把本地 `.html` 文件直接发微信打开。
