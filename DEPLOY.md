# 「安诺兑」腾讯云开发 CloudBase 上线指南

本目录已按 `wechat-h5-cloudbase-playbook` 规范整理完毕，可直接部署到腾讯云开发静态网站托管并在微信内打开。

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
2. **文档型数据库 → 新建 3 个集合**：
   - `flea_items`（商品集合）→ 权限选第 1 项 **「读取全部数据，修改本人数据」**；
   - `flea_wants`（买家「我想要」意向集合）→ 权限选第 1 项 **「读取全部数据，修改本人数据」**；
   - `flea_escrow`（委托收款 48h 担保结算单集合）→ 权限设自定义安全规则 `{ "read": true, "write": true }`（以便买家下单、确认/退货，以及管理员在结算台核账结款）。
3. **环境设置 → 安全配置 → Web 安全域名**：确认托管域名在列。

## 3. 首次部署与后续更新
- **首次部署**：CloudBase 控制台 → **静态网站托管 → 本地项目上传** → 文件类型选 **文件夹**，上传 `f:\myAiPrj\shiwuji\dist\` → 填英文项目名（如 `shiwuji`）→ 框架选「其他」、构建命令留空、输出目录填 `.` 或留空 → 点击 **立即部署**。
- **后续修改（3 步法）**：
  1. 点进已有静态网站应用详情（不要点新建项目）；
  2. 点右上角 **「更新服务」**，重新上传整个 `dist\` 文件夹并滚到最底部确认；
  3. 切到 **「部署版本」** 等最新版本号变绿「成功」后，微信内点右上角 `···` →「刷新」即可。
- **注意**：微信内请直接打开 **HTTPS 线上链接**，不要把本地 `.html` 文件直接发微信打开。
