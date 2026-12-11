# dsh-github-console

[English](README.en.md) | 简体中文

DSH 右侧栏的 GitHub 控制台：账号 / 组织 / 仓库状态看板 + 常用操作，不用打开浏览器。

![GitHub 控制台概览](docs/overview.png)

![仓库文件浏览（左右分栏）](docs/files-split.png)

![README 预览](docs/readme.png)

## 安装

前置：DSH 0.2.x（在 0.2.2-rc.5 上验证）、Node >= 22。

    dsh plugin --profile desktop add github:no-Lord/dsh-github-console

把 desktop 换成你实际使用的 profile 名（web / headless 等）。装完完全退出并重开 DSH，右侧栏「开始」里会出现「GitHub 控制台」。

也可以直接从 Release 的预构建包安装（不需要构建、不需要 npm）：

    dsh plugin --profile desktop add https://github.com/no-Lord/dsh-github-console/releases/download/v0.1.0/dsh-github-console-0.1.0.tgz

### 配置 token

插件不写死 token：host 从 DSH 的 credential store 读取（记录 dsh-github/token），不会交给浏览器。两种配法：

- 面板右上角「设置」→ 粘贴 token → 保存；
- 在对话里执行 github_auth login。

权限建议：经典 token 勾 repo + workflow；细粒度 token 勾 Contents RW、Issues RW、Pull requests RW、Actions RW、Metadata R。

### 卸载

    dsh plugin --profile desktop remove dsh-github-console

## 兼容性

| 项目 | 版本 |
|---|---|
| DSH | 0.2.2-rc.5 实测；声明 `engines.dsh: >=0.2.0 <0.3.0` |
| Node | >= 22 |
| 平台 | web 客户端（右侧栏页签 + 悬浮胶囊） |

## 权限与安全

- token 只从 DSH credential store 读取（记录 `dsh-github/token`），host 代为请求，不交给浏览器
- 读取范围以 token 可见范围为准：仓库、Issue、PR、提交、Actions、通知
- 写入只在你点击后发生：建 Issue、评论、关 Issue、合并 PR、重跑、star、建仓库、标记通知已读
- 文件缓存落在 `~/.dsh/github-console/cache`，按 commit SHA 存储，可在设置里清理或关闭
- 代码预览是纯文本，不执行仓库内容

## 功能

- 概览：当前账号、公开/私有仓库数、组织、API 配额、star 合计、未关 issue 合计
- 组织页：点击组织名称进入组织页，显示组织信息、仓库数、该组织下的仓库列表，可打开组织主页
- GitHub 全站搜索：顶栏下方常驻搜索栏，支持 仓库 / Issues / 用户 / 代码 四种类型，按 star 排序搜任意公开仓库（支持 language:/stars: 等 GitHub 语法），点结果直接看 issue/PR
- 仓库列表：本地搜索、按最近推送 / star / issue 数 / 名称排序，公开/私有过滤
- 仓库详情：star/fork/issue 统计；文件页左右分栏（左侧文件/目录列表，右侧代码预览，点文件即时切换，可切换分支）；Issues、PR、Actions（可重跑）、最近提交
- 仓库列表/搜索结果里的每个仓库都标「公开 / 私有」
- 常用操作：新建仓库（个人或组织、私有/公开）、新建 Issue、关闭 Issue、评论、合并 PR（squash）、重跑 CI、Star、打开网页
- 悬浮胶囊（可选）：右下角常驻小胶囊，点开展示账号、仓库/star/issue 统计与最近仓库，可一键打开右侧栏控制台；默认关闭，在控制台首页顶部操作条点「显示悬浮窗」开启/隐藏
- 胶囊可拖动：按住胶囊或卡片标题栏拖动，位置存在 localStorage（ghc.capsule.pos），窗口缩放时自动夹回可视区
- 缓存：目录/文件按 `repo|commit SHA|path` 内容寻址（同一 commit 永久命中，无过期）；分支列表 5 分钟；概览 45s、仓库详情 20s；文件页分支旁的刷新按钮重新解析分支头 SHA，只有新 commit 的内容才重新下载
- 通知：顶栏铃铛未读角标 + 通知页（未读/最近记录、标为已读、全部已读），控制台/悬浮窗/通知共用一个刷新计时器（默认 1 小时）；悬浮胶囊同步显示未读数
- 设置：文件缓存开关 / 上限 MB / 已用量 / 一键清理（磁盘缓存落盘在 ~/.dsh/github-console/cache，按 commit SHA 存，超上限自动淘汰最久未访问的）
- 设置：查看连接状态与 token 来源，粘贴替换 token；内置「在哪里获取 token」分步说明与 GitHub 令牌页直达按钮；代码预览开关（关闭后文件页只显示列表）；中文/英文热切换（无需重启）

## 数据与安全

- token 只存在 DSH credential store（记录 dsh-github/token），由 host 半读取，不交给浏览器
- host 只注册 /github-console/* 精确路由，POST 做同源校验
- 与对话里的 github_* 工具共用同一个 token

## 结构

- lib/index.js：host 半，webServer 路由，代理 GitHub REST，读写 credential store
- client.js：client 半，window.__ModuleLoader__ bundle，注册右侧栏页签与「开始」指南入口
- cordis.patch.yml：host 插件插入

## 路由

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | /github-console/api/summary | 账号 + 组织 + 仓库 + 配额 |
| GET | /github-console/api/repo?repo=owner/name | 仓库详情 + issues/pulls/runs/commits |
| GET | /github-console/api/branches?repo=owner/name | 分支列表 |
| GET | /github-console/api/tree?repo=owner/name&ref=&path= | 目录列表 / 文件内容 |
| GET | /github-console/api/notifications | 未读通知 + 最近记录 |
| GET/POST | /github-console/api/cache | 磁盘缓存状态 / 修改上限、开关、清理 |
| POST | /github-console/api/action | 白名单写操作 |
| GET | /github-console/api/status | 连接状态 |
| POST | /github-console/api/token | 保存 token 到 credential store |

## 已知限制

- Star 按钮只做「加星」，不做取消（避免误触）
- 列表只取前 100 个仓库；issue/PR 只取前 30 条
- 合并 PR 固定 squash
- 需要 DSH 0.2.x 的 sidebarRightTabs 服务（0.2.2-rc.5 已验证）
## 许可证

MIT，见 [LICENSE](LICENSE)。