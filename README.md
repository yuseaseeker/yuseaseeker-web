# 欲海星辰 YUSEASEEKER · 官网

一个零依赖的静态单页站点，直接部署即可。

```
index.html          页面结构与文案
styles.css          全部样式（含响应式与动效）
app.js              星空背景、滚动动效、移动端菜单、表单转邮件
favicon.svg         站点图标
logo.html           品牌标识预览页（不参与官网导航，可删除或单独部署）
assets/
  logo-mark.svg             图形标志
  logo-horizontal.svg       深色背景横向组合
  logo-horizontal-light.svg 浅色背景横向组合
```

## 本地预览

直接双击 `index.html` 即可。若需要本地服务器：

```bash
npx serve .
```

## 当前内容

- 商务邮箱：`yuseaseeker@chengbuwan.com`
- 自有项目：免费 SSL 申请 → <https://freessl.chengbuwan.com>
- 合作方：WAY 工作室，合作项目 `WAY win10`

## 上线前还可以补充

| 位置 | 当前值 | 说明 |
| --- | --- | --- |
| 页脚备案号 | `备案号占位` | 换成真实 ICP 备案号并链接到 `https://beian.miit.gov.cn` |
| 社交账号 | 未添加 | 有公众号 / GitHub / B 站等可在页脚补充 |
| 统计 | 未添加 | 可在 `</body>` 前加 EdgeOne 或第三方统计脚本 |

页面文案、章节顺序、颜色都在 `styles.css` 顶部的 `:root` 变量与 `index.html` 中，改起来很直接。

## 设计说明

- 深色底 + 星野 canvas，呼应「欲海星辰」；金色星点与青绿海光双主色。
- 参考 MercurySeek 的版式：巨幅背景字标、轨道线、居中大标题、编号章节、4 列数据条。
- 字号、间距全部使用 `clamp()`，从 360px 到 4K 平滑适配。
- 交互全部是渐进增强：禁用 JS 时内容依然完整可读。
- 已适配 `prefers-reduced-motion`，并做了键盘焦点、跳转链接与语义化标签。

---

## Web OS 系统（os 目录）

`os/` 是一套浏览器桌面系统：窗口管理、任务栏、开始菜单、内置浏览器，
以及文档 / 表格 / 演示 / TXT 文本四类本地文件。

### 启动（同端口托管官网首页 + 系统）

```bash
cd os
node server.js    # 零依赖，Node 18+；默认 8080，可用 PORT=xxxx 换端口
```

| 地址 | 内容 |
| --- | --- |
| `http://localhost:8080/` | 本官网首页 |
| `http://localhost:8080/os/` | Web OS 桌面系统 |
| `http://192.168.x.x:8080/os/` | 手机 / 局域网设备访问系统 |

顶部导航与移动端「三条杠」菜单、页脚都有「Web OS 系统」直达链接。

### 内置浏览器（家庭 IP 直连）

搜索与网页抓取从本机网络发出，不再依赖公共 CORS 代理：

- `/api/search?q=` 搜索（必应 RSS → 百度 → DuckDuckGo 兜底）
- `/api/proxy?url=` 抓网页正文（阅读模式）
- `/api/frame?url=` 站点拒绝 iframe 时同源代开（页面模式兜底）

详见 `os/启动说明.md`。注意：你家网络本身不可达的站点（维基百科、GitHub 等）依旧无法打开，属网络环境限制。

### 桌面功能要点

- 桌面右键 → 新建：文档 / 表格 / 演示 / **文本文件 (TXT)**
- TXT 在写字板中以纯文本模式打开，保存即纯文本
- 手机 / 窄屏（< 700px）窗口自动最大化；桌面图标按列自动换行排布


---

## 线上地址

- 仓库：<https://github.com/yuseaseeker/yuseaseeker-web>
- 站点：<https://yuseaseeker.chengbuwan.com/>
- 备用：<https://yuseaseeker.github.io/yuseaseeker-web/>

## 部署到 GitHub Pages

仓库已初始化（分支 `main`），`CNAME` 与 `.nojekyll` 已就位。

### 1. 推代码

```bash
cd 默认项目
git remote add origin https://github.com/yuseaseeker/yuseaseeker-web.git
git push -u origin main
```

### 2. 开 Pages

仓库 → Settings → Pages：

- Source 选 **Deploy from a branch**
- Branch 选 `main`，目录 `/ (root)`
- 保存

### 3. 配域名（子域名方式，不动根域名）

在你的 DNS 服务商给 `yuseaseeker` 加一条记录：

| 类型 | 主机记录 | 记录值 |
| --- | --- | --- |
| CNAME | `yuseaseeker` | `yuseaseeker.github.io` |

不要删改 `chengbuwan.com` 根域名已有的 A / CNAME 记录。

等解析生效（几分钟到几小时），回到 Settings → Pages 勾选 **Enforce HTTPS**。

### 4. 关于内置浏览器

GitHub Pages 是纯静态托管，`os/server.js` 那套本机代理**不会运行**。
浏览器应用已做降级：探测不到 `/api/ping` 时自动改用公共代理，
只是国内网络下公共代理经常不通，搜索可能仍然失败。

要完整的家庭 IP 直连搜索，得让 `node os/server.js` 在能访问网络的机器上跑着。
