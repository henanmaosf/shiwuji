# 安诺兑（Annuodui）项目交接文档（HANDOFF）

> 本文件用于跨设备/新对话无缝接续开发。在新机器打开工作区后，请让 AI 先完整阅读本文件。

---

## 1. 项目概览

- **项目名称**：安诺兑（Annuodui）—— 邻里与熟人圈信任流转、好货推荐与巧手服务担保平台（WeChat H5 + Supabase 免费版 + GitHub Pages 免费静态托管）
- **核心代码文件**：
  - 源码：`shiwuji/index.html`（单文件 HTML/CSS/JS，零构建依赖，直连 Supabase PostgREST API）
  - 静态镜像：`shiwuji/dist/index.html`（与根目录 `index.html` 保持同步）
  - 旧入口跳转页：`shiwuji/tcb_redirect/index.html`（独立部署至原 CloudBase `/annuodui/`，自动跳转至 GitHub Pages 主站并保留参数）
- **线上访问地址**：
  - **GitHub Pages（主线上入口，永久免费）**：`https://henanmaosf.github.io/shiwuji/`
  - 原 CloudBase 静态托管（已设为自动跳转过渡页）：`https://slight-parakeet-d8f9r87y3a5112b6-1301471784.tcloudbaseapp.com/annuodui/`
- **后端数据库（Supabase 免费版）**：
  - Project URL：`https://gvslnpirunqooupmgiuz.supabase.co`
  - 数据表：`flea_items`（商品）、`flea_wants`（买方意向）、`flea_escrow`（担保单 / 交易流水 / 管理员配置），表结构统一采用 `(id text primary key, data jsonb, created_at bigint)`，前端仅使用 Publishable Key（`apikey` 请求头）读写。

---

## 2. 已完成的核心功能与文案规范

### 2.1 首页设计（移动端一屏适配）
- 取消顶部标题栏，留出首屏空间。
- 顶部：全局模糊搜索栏（全站货品、服务、卖家）。
- 中上部：**动态轮播图**，随机从三大模块已保存的照片中抽取最多 10 张（不足 10 张则按实际数量轮播）。
- 中部：三大模块紧凑入口卡片（支持长按预览）：
  1. **好物相赠**：`曾心爱之物，免费相赠或适当价格结缘有缘人`
  2. **朋友圈小集市**：`熟人圈子推荐的物品，有喜欢不妨一试，相识始于真诚`
  3. **巧手相助**：`熟人圈子推荐的靠谱师傅，服务价格透明，绕过消费陷阱`
- 底部：左侧 `云端实时同步` 状态标签，右侧 `🛡️ 系统`（系统管理入口）。
- 子模块顶部：极简导航（`← 返回上页` + `我的` / `+ 发布`），支持手机物理/手势返回键同步（`history.pushState` / `popstate`），全站无横向溢出。

### 2.2 模块一「好物相赠」零元相赠专项规范
- 录入表单：出手价默认提示 `0表示免费赠送`，非必填（留空默认按 `0` 处理）；出手价为空或 `0` 时默认隐藏「委托收款」，填写大于 `0` 的数值后再显示。
- 价格为 `0` 元的商品：
  - 列表卡片图片左上角显示 **「免费相赠」**（不显示「在售」），图片下方不显示「零元相赠」。
  - 赠送方已有成交建档记录时，红色徽章显示 **「❤️ 热心好友 · 免费赠送成功X次」**（仅统计已标记「已出」成交建档的次数）。
  - 详情页状态显示 **「等有缘人领取」**（不显示「在售」）。
  - 详情页隐藏「委托收款」区域。
  - 联系方式标题显示 **「物品赠送方联系方式」**（尊重赠送方，不称「卖家」）。
  - 积分提示文案：`零元相赠，按赠送时的原物价 10:1 获积分`（不显示括号换算说明）。
- 全站云端写操作（编辑、改状态、调库存、重新上架、删除、意向与担保单）：已切换为前端直连 Supabase PostgREST API 并校验云端写入返回，杜绝“假保存”。

### 2.3 积分体系（10:1）与流水查询
- 零元相赠交易成功时，赠送方按 `原物价 / 10` 获得积分（保留两位小数，四舍五入）。
- 购买标价商品（非零元）时，积分可按 `1 积分 = ¥10` 折算抵扣现金，交易成功后积分由买方划转至卖方。
- 出售方在发布新商品弹窗中，可通过「查询」按钮自助查询本人的历史交易流水与积分记录。

### 2.4 模块三「巧手相助」专项机制
- 上门结构化报价单 + 手写电子签名板（支持触摸与鼠标）+ 服务方承诺门禁。
- 7 天担保与双倍费率（≤50 收 ¥2 / ＞50 收 4%）；两段式瑕疵止付（先结清配件费，工时费止付进入一次性协商）+ 电子凭证与非居间法律声明。

### 2.5 系统管理（原「结算台」）
- 入口：首页底部 `🛡️ 系统`，标题为「系统管理」，提交按钮为「确认」。
- 默认管理员密码：已隐藏（首次部署默认口令由管理员私下保管，进入「🛡️ 系统」后可在界面内随时修改）。
- **密码安全限制**：每人当日最多 **5 次** 输入机会；输错提示当日剩余次数；第 5 次输错自动退出并锁定当日输入，次日自动恢复。
- 管理功能：三大专区担保单处理、各模块展示物品件数与总价值统计、积分排行榜、全站交易流水检索与修改、CSV 导出。

---

## 3. 配套运营文档与物料（均在 `shiwuji/` 下）
- 运营与运维手册：`shiwuji/项目运营与运维手册.md`
- 招商与用户推广手册：`shiwuji/安诺兑_招商与用户推广手册.md`
- 海报与二维码：`shiwuji/posters/`（含招商海报、用户使用指南海报、正式访问二维码）
- 演示视频：`shiwuji/annuodui_feature_demo_9x16.mp4`

---

## 4. 新机器安装 Git、拉取项目与双机同步指南

> **路径说明**：不必在另一台机器上提前手动建 `shiwuji` 文件夹，也不必强制和原机器盘符完全一致。只需选一个顺手的父目录（如 `D:\myAiPrj` 或 `F:\myAiPrj`），执行 `git clone` 时 Git 会**自动创建 `shiwuji` 文件夹**。

### 4.1 在新机器安装 Git（如尚未安装）
右键以**管理员身份**打开 **PowerShell**，执行：
```powershell
winget install --id Git.Git -e --source winget --accept-package-agreements --accept-source-agreements
```
（或前往 https://git-scm.com/downloads/win 下载安装包双击一路点 Next 安装。装完后重新打开一个 PowerShell 窗口。）

### 4.2 从 GitHub 拉取本项目
打开 PowerShell，进入你想存放项目的父目录并拉取仓库：
```powershell
# 1. 创建并进入父目录（盘符可按新机器实际情况改为 D: / E: / F:）
mkdir D:\myAiPrj -Force
cd D:\myAiPrj

# 2. 拉取仓库（会自动创建 shiwuji 文件夹；首次拉取私有仓库会弹窗提示登录 GitHub，点浏览器授权即可）
git clone https://github.com/henanmaosf/shiwuji.git

# 3. 进入项目目录
cd shiwuji
```

### 4.3 在新机器配置腾讯云开发 CLI（用于一键部署线上版本）
```powershell
npm install -g @cloudbase/cli
tcb login
```
（执行 `tcb login` 后按提示在浏览器扫码确认即可。）

### 4.4 在新机器用 Antigravity 无缝接着聊
1. 在新机器的 Antigravity 中打开刚才拉取的 `shiwuji` 文件夹。
2. 新建一个对话，第一句发送：
   > “请先阅读 `HANDOFF.md`，我们接着之前的进度继续。”

### 4.5 日常两台机器同步代码（常用 3 条命令）
- **开始干活前（拉取另一台机器的最新修改）**：
  ```powershell
  git pull
  ```
- **改完代码后（上传到 GitHub）**：
  ```powershell
  git add -A
  git commit -m "更新说明"
  git push
  ```

### 4.6 会话口令自动同步规则（`GEMINI.md`）
项目根目录已配置 Antigravity 项目级规则文件 `GEMINI.md`（随 Git 仓库在两台机器间自动同步，无需重复创建）。在 Antigravity 中直接打开 `shiwuji` 文件夹即可自动生效：
- **高效直行**：不涉及操作系统危险操作、不可逆删除或冲突的常规开发、部署与 Git 同步操作，AI 直接执行并汇报结果，不再反复征求同意。
- **开工口令**：在会话中说 **“开始工作”**（或“开工”、“继续开发”等），AI 直接自动执行 `git pull` 并汇报更新，同时在新对话中顺手读取 `HANDOFF.md` 接续进度。
- **收工口令**：在会话中说 **“今天至此，明天继续”**（或“今天先到这里”、“收工”等），AI 自动检查本地改动并直接完成 `git add`、`git commit` 与 `git push`（如 `index.html` 未同步 `dist/index.html` 会自动同步）。
- **安全底线**：仅遇到冲突、系统高危操作或不可逆删除时才暂停请示，绝不擅自执行 `git push --force` 或 `git reset --hard`。

---

## 5. 修改代码后的标准部署流程
### 5.1 GitHub Pages 自动发布（推荐）
直接将修改后的 `index.html`（并同步 `dist/index.html`）提交并推送到 GitHub `main` 分支即可自动生效（约 30–60 秒）：
```powershell
Copy-Item index.html dist\index.html -Force
git add -A
git commit -m "更新说明"
git push
```

### 5.2 旧腾讯云自动跳转页部署（`tcb_redirect/index.html`）
原 CloudBase `/annuodui/` 路径已改为自动跳转过渡页（指向 `https://henanmaosf.github.io/shiwuji/`），如需更新跳转页：
```powershell
tcb hosting deploy tcb_redirect annuodui -e slight-parakeet-d8f9r87y3a5112b6
```

---

## 6. 架构迁移记录（2026-12-23：CloudBase → GitHub Pages + Supabase）
- **迁移原因**：原腾讯云开发（CloudBase）免费额度/套餐到期导致环境 `slight-parakeet-d8f9r87y3a5112b6` 被隔离（访问返回 `HTTP 402 ENV_ISOLATED`），且原方案需同时维护 SDK、匿名登录、云函数 `annuodui-db` 与 OPA 策略；为实现长期零成本、免运维稳定运行，决定全面迁移至 **GitHub Pages + Supabase 免费版**。
- **迁移路径**：
  - **前端托管**：CloudBase `/annuodui/` → GitHub Pages `https://henanmaosf.github.io/shiwuji/`（原 `/annuodui/` 部署独立跳转页 `tcb_redirect/index.html` 过渡）；
  - **数据库层**：CloudBase 文档库 + 云函数 `annuodui-db` → Supabase PostgreSQL（`https://gvslnpirunqooupmgiuz.supabase.co`），保留 `flea_items` / `flea_wants` / `flea_escrow` 三张表，统一 `(id text primary key, data jsonb, created_at bigint)` 结构，前端原生 `fetch` 直连 PostgREST。
- **迁移过程**：
  1. 在 Supabase 建表并改造 `index.html` / `dist/index.html` 直连 Supabase PostgREST API（提交 `6900e94`）；
  2. 新建并部署旧入口自动跳转页 `tcb_redirect/index.html`（保留 URL 参数与 hash + 手动兜底按钮），同步重绘 `800×800` 新二维码并无损替换招商海报与用户指南海报中的旧二维码（提交 `ef69cb2`）；
  3. 清除文档中的明文管理员口令，将仓库 `henanmaosf/shiwuji` 切换为 Public 并开启 GitHub Pages（`main` 分支 `/`，强制 HTTPS），实测 `https://henanmaosf.github.io/shiwuji/` 返回 `HTTP 200` 且 Supabase 读写正常。
  - 更详尽的对照表与部署说明见 `DEPLOY.md` 第 `0.1` 节。

---

## 7. Supabase 免费版容量与流量瓶颈预警及两步扩容方案

### 7.1 基准数据（当前图片 Base64 入库模式）
- **当前压缩参数**：商品实拍图 `960px / 0.72`（约 `150 KB/张`），微信二维码 `480px / 0.78`（约 `55 KB/张`），单件物品（含 2–3 张图与二维码）平均约 `400 KB`。
- **空间 vs 流量瓶颈**：
  - **数据库空间（500 MB 免费额度）**：约可存放 `900～1000 件` 物品，短期内空间充裕；
  - **月出口流量（5 GB/月 免费额度）**：当前采用首页/全站全量加载 `flea_items` 模式，**核心瓶颈在月流量而非空间**——全站 **50 件** 时单次拉取约 20 MB，5 GB/月约可支撑打开 **250 次/月**；达到 **100 件** 时仅约 **125 次/月**。

### 7.2 预警线（何时触发扩容）
- 打开「🛡️ 系统」管理后台，顶部 **Supabase 容量与流量健康检测条** 亮 **🟡 黄灯**（单次加载 `10～15 MB` 或物品 `31～45 件`）或 **🔴 红灯**（单次加载 `> 15 MB` 或物品 `> 45 件`）；
- 或在 Supabase 控制台 → **Settings → Usage** 观察到当月 Egress（出口流量）超过 **60%**（约 `3 GB`）。

### 7.3 两步扩容方案
1. **解决方案一（5 分钟快修 · 容量与流量翻倍）**：
   - 将 `index.html`（并同步 `dist/index.html`）中 `compressImageFile` 的商品图默认压缩参数从 `960px / 0.72` 调整为 **`720px / 0.60`**，单图体积直接减半，数据库容量与 5 GB/月可支撑打开次数同步翻倍。
2. **解决方案二（治本扩容 · 流量直降 80%～90%）**：
   - 将商品图片从数据库 Base64 迁移至 **Supabase Storage**（免费版另赠 **1 GB 对象存储**），`flea_items` 仅保存图片外链 URL；
   - 列表页按需仅加载首图 URL，充分利用浏览器静态图片缓存，单次接口流量消耗可直降 **80%～90%**。

### 7.4 免费版休眠提醒
- **Supabase 免费版连续 7 天无任何访问会自动休眠（Paused）**：如遇页面无法拉取云端数据，登录 Supabase 控制台点击 **Restore project** 即可一键恢复（数据不丢失）。

---

## 8. 管理员微信消息推送（PushPlus + Supabase Edge Function）

### 8.1 推送架构与安全机制
- **调用链路**：`flea_wants` / `flea_messages` 新增记录 → Supabase **Database Webhooks**（`notify-new-want`、`notify-new-message`）→ Edge Function **`pushplus-notify`**（源码位于 `shiwuji/supabase/functions/pushplus-notify/index.ts`）→ PushPlus 接口（`https://www.pushplus.plus/send`）→ 管理员个人微信 **「pushplus 推送加」** 服务号。
- **密钥隔离**：`PUSHPLUS_TOKEN` 与 `WEBHOOK_SECRET` **仅保存在 Supabase 云端 Edge Functions → Secrets** 中，绝不写入 `index.html` 或 GitHub 仓库；函数已关闭 `Verify JWT with legacy secret`，改由请求头 `x-webhook-secret` 强校验防外部恶意调用。
- **触发场景与防重复**：
  1. `flea_wants`（INSERT）：反查 `flea_items` 获取专区、商品名称与卖家称呼，推送 **「【安诺兑 · 新买方问询】」** 及一键直达链接；
  2. `flea_messages`（INSERT）：自动过滤与 `flea_wants` 写入时间差 `≤ 3 秒` 的首条重复买方消息（避免一次问询推 2 条）；后续聊天推送 **「【安诺兑 · 新私聊消息】」**，`sender_role === 'system'`（锁定预订、成交、取消预订等）推送 **「【安诺兑 · 交易状态变更】」**。

### 8.2 日志排查、更换 Token 与临时关闭
- **日志排查**：打开 Supabase 控制台 → **Edge Functions → `pushplus-notify` → Logs**：
  - `200`：校验通过且已成功送达 PushPlus（如未弹出提醒，请检查微信「服务号」折叠栏或 PushPlus 官网发送记录）；
  - `401`：`x-webhook-secret` 与云端 `WEBHOOK_SECRET` 不一致，核对两个 Webhook 的 HTTP Header 并保存；
  - `502`：PushPlus 接口返回异常，重点检查 `PUSHPLUS_TOKEN` 是否有效或当日额度是否耗尽。
- **更换 Token / 轮换密钥**：前往 **Edge Functions → Secrets**，新增同名 `PUSHPLUS_TOKEN`（或 `WEBHOOK_SECRET`）覆盖保存即可立即生效（若更换 `WEBHOOK_SECRET`，需同步更新两个 Webhook 的 `x-webhook-secret`）。
- **临时关闭推送（二选一）**：
  1. 在 **Integrations → Database Webhooks** 中临时停用或删除 `notify-new-want`、`notify-new-message`；
  2. 或在 **Edge Functions → Secrets** 中删除 `PUSHPLUS_TOKEN`（函数检测到空 Token 会优雅跳过并返回 `200`，不影响前端业务）。

---

## 9. 长期规划提醒
- 待社区用户验证成熟后，建议注册并备案一个简短自定义域名（如 `annuodui.cn`），绑定到静态托管/国内 CDN，以进一步提升微信内打开速度并消除海外/默认域名提示。
