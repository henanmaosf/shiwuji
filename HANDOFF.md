# 安诺兑（Annuodui）项目交接文档（HANDOFF）

> 本文件用于跨设备/新对话无缝接续开发。在新机器打开工作区后，请让 AI 先完整阅读本文件。

---

## 1. 项目概览

- **项目名称**：安诺兑（Annuodui）—— 邻里与熟人圈信任流转、好货推荐与巧手服务担保平台（WeChat H5 + 腾讯云开发 CloudBase）
- **核心代码文件**：
  - 源码：`shiwuji/index.html`（单文件 HTML/CSS/JS，零构建依赖）
  - 部署目录：`shiwuji/dist/`（仅包含 `index.html` 与 `cloudbase.full.js`，每次修改 `shiwuji/index.html` 后需同步复制到 `shiwuji/dist/index.html`）
  - 云函数 V2：`shiwuji/functions/annuodui-db/`（`index.js`、`package.json`、`gateway-policy.rego`，解决 PG+pgdoc 环境下跨设备/重新登录后的云端写入权限问题）
- **线上访问地址**：
  `https://slight-parakeet-d8f9r87y3a5112b6-1301471784.tcloudbaseapp.com/annuodui/`
- **腾讯云开发环境**：
  - Env ID：`slight-parakeet-d8f9r87y3a5112b6`（PostgreSQL + pgdoc 文档型数据库 + 云函数 V2 `Nodejs24.11`）
  - Region：`ap-shanghai`
  - 静态托管路径：`annuodui`
  - 云函数名：`annuodui-db`（已绑定服务端 `CLOUDBASE_APIKEY` 并配置 OPA 网关策略仅放行匿名用户调用该函数）

---

## 2. 已完成的核心功能与文案规范

### 2.1 首页设计（移动端一屏适配）
- 取消顶部标题栏，留出首屏空间。
- 顶部：全局模糊搜索栏（全站货品、服务、卖家）。
- 中上部：**动态轮播图**，随机从三大模块已保存的照片中抽取最多 10 张（不足 10 张则按实际数量轮播）。
- 中部：三大模块紧凑入口卡片（支持长按预览）：
  1. **好物托付**：`曾心爱之物，免费或适当价格托付给有缘人`
  2. **熟人好货**：`熟人圈子推荐的物品，有喜欢不妨一试，相识始于真诚`
  3. **巧手相助**：`熟人圈子推荐的靠谱师傅，服务价格透明，绕过消费陷阱`
- 底部：左侧 `云端实时同步` 状态标签，右侧 `🛡️ 系统`（系统管理入口）。
- 子模块顶部：极简导航（`← 返回上页` + `我的` / `+ 发布`），支持手机物理/手势返回键同步（`history.pushState` / `popstate`），全站无横向溢出。

### 2.2 模块一「好物托付」零元相赠专项规范
- 录入表单：出手价默认提示 `0表示免费赠送`，非必填（留空默认按 `0` 处理）；出手价为空或 `0` 时默认隐藏「委托收款」，填写大于 `0` 的数值后再显示。
- 价格为 `0` 元的商品：
  - 列表卡片图片左上角显示 **「免费相赠」**（不显示「在售」），图片下方不显示「零元相赠」。
  - 赠送方已有成交建档记录时，红色徽章显示 **「❤️ 热心好友 · 免费赠送成功X次」**（仅统计已标记「已出」成交建档的次数）。
  - 详情页状态显示 **「等有缘人领取」**（不显示「在售」）。
  - 详情页隐藏「委托收款」区域。
  - 联系方式标题显示 **「物品赠送方联系方式」**（尊重赠送方，不称「卖家」）。
  - 积分提示文案：`零元相赠，按赠送时的原物价 10:1 获积分`（不显示括号换算说明）。
- 全站云端写操作（编辑、改状态、调库存、重新上架、删除、意向与担保单）：均已校验云端实际写入条数（`assertCloudWriteOk`），同设备直写失败或被权限拦截时自动降级调用云函数 `annuodui-db` 完成云端写入，杜绝“假保存”。

### 2.3 积分体系（10:1）与流水查询
- 零元相赠交易成功时，赠送方按 `原物价 / 10` 获得积分（保留两位小数，四舍五入）。
- 购买标价商品（非零元）时，积分可按 `1 积分 = ¥10` 折算抵扣现金，交易成功后积分由买方划转至卖方。
- 出售方在发布新商品弹窗中，可通过「查询」按钮自助查询本人的历史交易流水与积分记录。

### 2.4 模块三「巧手相助」专项机制
- 上门结构化报价单 + 手写电子签名板（支持触摸与鼠标）+ 服务方承诺门禁。
- 7 天担保与双倍费率（≤50 收 ¥2 / ＞50 收 4%）；两段式瑕疵止付（先结清配件费，工时费止付进入一次性协商）+ 电子凭证与非居间法律声明。

### 2.5 系统管理（原「结算台」）
- 入口：首页底部 `🛡️ 系统`，标题为「系统管理」，提交按钮为「确认」。
- 默认管理员密码：`6311425`（可在系统管理界面内修改）。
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
### 5.1 前端静态托管部署
```powershell
# 1. 同步源码到 dist
Copy-Item index.html dist\index.html -Force

# 2. 部署到腾讯云开发静态托管
tcb hosting deploy dist annuodui -e slight-parakeet-d8f9r87y3a5112b6
```

### 5.2 云函数 `annuodui-db` 更新与网关策略（仅改动云函数或新建环境时需要）
```powershell
# 1. 安装生产依赖（Nodejs24.11 需本地随包上传）
cd functions\annuodui-db
npm install --omit=dev
cd ..\..

# 2. 更新云函数代码（注意用 code update，避免 CLI 3.10.1 fn deploy 已知报错）
tcb fn code update annuodui-db --dir functions/annuodui-db -e slight-parakeet-d8f9r87y3a5112b6

# 3. 同步 OPA 网关放行策略（允许匿名用户调用 annuodui-db）
tcb gateway policy set -f functions/annuodui-db/gateway-policy.rego --yes -e slight-parakeet-d8f9r87y3a5112b6
```
（详细首次创建与「服务端 API Key」绑定步骤见 `DEPLOY.md`。）

---

## 6. 长期规划提醒
- 待社区用户验证成熟后，建议注册并备案一个简短自定义域名（如 `annuodui.cn`），绑定到 CloudBase 静态托管，以消除微信内访问默认域名的安全提示并提升打开速度。
