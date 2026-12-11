/**
 * dsh-github-console · Client 半
 *
 * 右侧栏页签「GitHub 控制台」：
 *   概览（账号 / 组织 / 仓库）→ 仓库详情（Issues / PR / Actions / 提交）→ 设置（token 状态）。
 * 数据全部来自 host 的 /github-console/api，token 不进浏览器。
 */

window.__ModuleLoader__.load({
  id: 'dsh-github-console',
  factory(require) {
    const React = require('react')
    const { useCallback, useEffect, useMemo, useRef, useState } = React
    let LANG = (() => {
      try {
        const saved = localStorage.getItem('ghc.lang')
        if (saved === 'zh' || saved === 'en') return saved
      } catch (error) {}
      return String(navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en'
    })()

    const setLanguage = (next) => {
      if (next !== 'zh' && next !== 'en') return
      LANG = next
      try {
        localStorage.setItem('ghc.lang', next)
      } catch (error) {}
      window.dispatchEvent(new Event('ghc-lang-change'))
    }

    const EN = {
      'GitHub 控制台': 'GitHub Console',
      'GitHub 控制台（可拖动）': 'GitHub Console (draggable)',
      '账号 / 组织 / 仓库状态': 'Account / orgs / repos',
      '组织': 'Orgs',
      '个': '',
      '无': 'none',
      '还没有加入组织': 'Not in any organization yet',
      '仓库': 'Repositories',
      '公开': 'Public',
      '私有': 'Private',
      '全部': 'All',
      '最近推送': 'Recently pushed',
      '按 star': 'By stars',
      '按 issue 数': 'By issues',
      '按名称': 'By name',
      '搜索仓库名 / 描述': 'Filter your repos by name / description',
      '没有匹配的仓库': 'No matching repositories',
      '刷新数据': 'Refresh',
      '刷新中…': 'Refreshing…',
      '＋ 新建仓库': '+ New repo',
      '◉ 悬浮窗已显示': '● Capsule shown',
      '◌ 显示悬浮窗': '○ Show capsule',
      '★ 合计 ': 'Stars ',
      '未关 issue ': 'Open issues ',
      'API 剩余 ': 'API ',
      '打开网页': 'Open on GitHub',
      '新建 Issue': 'New issue',
      '刷新': 'Refresh',
      '返回仓库列表': 'Back to repos',
      '文件': 'Files',
      '提交': 'Commits',
      '加载目录…': 'Loading directory…',
      '加载文件…': 'Loading file…',
      '加载 Issues…': 'Loading issues…',
      '加载 PR…': 'Loading pull requests…',
      '加载 Actions…': 'Loading runs…',
      '加载提交…': 'Loading commits…',
      '点击左侧文件查看内容': 'Select a file on the left to preview it',
      '关闭预览': 'Close preview',
      '连接': 'Connection',
      '状态': 'Status',
      '语言': 'Language',
      '代码预览': 'Code preview',
      '如何获取 token': 'How to get a token',
      '1. 打开 GitHub 的 Fine-grained tokens（推荐）或 Classic tokens；': '1. Open GitHub Fine-grained tokens (recommended) or Classic tokens;',
      '2. Generate new token，Name 随便填，Expiration 选 90 天；': '2. Generate new token, any name, expiration 90 days;',
      '3. 细粒度选 All repositories，权限 Contents/Issues/Pull requests/Actions 读写 + Metadata 读；': '3. Fine-grained: All repositories; Contents/Issues/Pull requests/Actions RW + Metadata R;',
      '4. 经典 token 勾 repo + workflow；': '4. Classic token: check repo + workflow;',
      '5. 复制 github_pat_ / ghp_ 开头的字符串粘贴到上面。': '5. Copy the github_pat_ / ghp_ string and paste it above.',
      '注意：token 只显示一次；组织仓库可能需要管理员批准；缺权限会 403。': 'Note: the token is shown once; org repos may need admin approval; missing scopes return 403.',
      '关闭后文件页只显示列表，点文件直接在浏览器打开。': 'When off, the Files tab lists files and opens them on GitHub.',
      '按 commit SHA 缓存；超过上限自动删除最久未访问的文件；关闭磁盘缓存会清理已有缓存。': 'Cached by commit SHA; LRU eviction over the limit; disabling clears the disk cache.',
      '通知': 'Notifications',
      '未读': 'unread',
      '没有未读': 'No unread',
      '全部已读': 'Mark all read',
      '已读': 'Read',
      '没有通知': 'No notifications',
      '检查间隔': 'Check interval',
      '刷新': 'Refresh',
      '间隔': 'Interval',
      '不检查': 'Off',
      '15 分钟': '15 minutes',
      '30 分钟': '30 minutes',
      '1 小时': '1 hour',
      '2 小时': '2 hours',
      '立即刷新': 'Refresh now',
      '控制台、悬浮窗和通知共用这个计时器，默认 1 小时；修改后会重置倒计时。': 'One shared timer for the console, capsule and notifications. Defaults to 1 hour; changing it resets the countdown.',
      '立即检查': 'Check now',
      '不检查': 'Off',
      '有未读时，顶栏铃铛和右下角悬浮胶囊会显示未读数。': 'Unread counts appear on the header bell and the floating capsule.',
      '显示': 'Display',
      '在文件页显示代码预览': 'Show code preview in the Files tab',
      '关闭后文件页只显示文件列表，点文件直接在浏览器打开；缓存与分支浏览不受影响。': 'When off, the Files tab only lists files and opens them on GitHub; caching and branches still work.',
      '空目录': 'Empty directory',
      '目录': 'dir',
      '二进制文件，无法在面板里预览': 'Binary file — cannot preview here',
      '文件较大（超过 1MB），请在浏览器中查看': 'File is larger than 1MB — open it in the browser',
      '…（已截断，完整内容请打开网页）': '… (truncated, open on GitHub for the full file)',
      '刷新分支并重新拉取当前目录（Git 节点变了才会重新下载）': 'Refresh branches and reload this directory (re-download only when the commit changes)',
      '没有打开的 Issue': 'No open issues',
      '关闭': 'Close',
      '没有打开的 PR': 'No open pull requests',
      '合并': 'Merge',
      '没有 Actions 运行记录': 'No workflow runs',
      '重跑': 'Re-run',
      '没有提交记录': 'No commits',
      '搜索 GitHub 仓库': 'Search GitHub',
      '搜索 GitHub：仓库 / Issue / 用户 / 代码': 'Search GitHub: repos / issues / users / code',
      '搜索': 'Search',
      '搜索中': 'Searching',
      '搜索中…': 'Searching…',
      '结果': 'Results',
      '加载更多': 'Load more',
      '没有找到匹配结果，换个关键词或类型试试': 'No results — try another keyword or type',
      '输入关键词后回车，或点右侧「搜索」': 'Type a keyword and press Enter, or click Search',
      '用户': 'Users',
      '代码': 'Code',
      '连接设置': 'Connection',
      '替换 token': 'Replace token',
      '保存 token': 'Save token',
      '保存': 'Save',
      '保存中…': 'Saving…',
      '已保存': 'Saved',
      '已保存，并验证通过': 'Saved and verified',
      '在哪里获取 token': 'Where to get a token',
      '打开 GitHub 令牌设置页': 'Open GitHub token settings',
      '说明': 'Notes',
      '文件缓存': 'File cache',
      '磁盘缓存已启用': 'Disk cache enabled',
      '磁盘缓存已关闭': 'Disk cache disabled',
      '读取中…': 'Loading…',
      '启用磁盘缓存（按 commit SHA 存，重启后仍命中）': 'Enable disk cache (stored by commit SHA, survives restarts)',
      '上限': 'Limit',
      '清理缓存': 'Clear cache',
      '缓存服务需要重启一次 DSH 后生效': 'Cache service needs one DSH restart to activate',
      '找不到组织信息，刷新试试': 'Org info not found — try refreshing',
      '打开组织主页': 'Open org page',
      '新建仓库': 'New repository',
      '归属': 'Owner',
      '我的账号': 'My account',
      '（组织）': ' (org)',
      '仓库名': 'Repository name',
      '简介（可选）': 'Description (optional)',
      '私有仓库': 'Private repository',
      '初始化 README（推送已有项目时建议取消）': 'Initialize with README (uncheck when pushing an existing project)',
      '取消': 'Cancel',
      '确定': 'OK',
      '创建': 'Create',
      '标题': 'Title',
      '正文（可选）': 'Body (optional)',
      '标题不能为空': 'Title is required',
      '仓库名不能为空': 'Repository name is required',
      'Issue 已创建': 'Issue created',
      '仓库已创建': 'Repository created',
      '完成': 'Done',
      '处理中…': 'Working…',
      '最小化': 'Minimize',
      '隐藏': 'Hide',
      '打开控制台': 'Console',
      '没有仓库': 'No repositories',
      '加载中…': 'Loading…',
      '已连接 ': 'Connected ',
      ' 返回仓库列表': ' Back to repos',
      'ghp_… 或 github_pat_…': 'ghp_… or github_pat_…',
      '未连接': 'Not connected',
      '来源：': 'Source: ',
      '已用 ': 'Used ',
      '个分支': 'branches',
      '个文件': 'files',
      '1. 打开 GitHub 的 ': '1. Open GitHub ',
      '（推荐）或 ': ' (recommended) or ',
      '2. 点 Generate new token，Name 随便填（如 dsh-github），Expiration 选 90 天': '2. Click Generate new token, any name (e.g. dsh-github), expiration 90 days',
      '3. 细粒度：Repository access 选 All repositories（或只选要管的仓库）': '3. Fine-grained: Repository access → All repositories (or only the ones you manage)',
      '4. 权限勾选：Contents RW、Issues RW、Pull requests RW、Actions RW、Metadata R': '4. Permissions: Contents RW, Issues RW, Pull requests RW, Actions RW, Metadata R',
      '5. 经典 token：勾选 repo + workflow 两个 scope': '5. Classic token: check repo + workflow scopes',
      '6. 点 Generate，复制 github_pat_ / ghp_ 开头的字符串，粘贴到上面的输入框': '6. Click Generate, copy the github_pat_ / ghp_ string and paste it above',
      '注意：token 只显示一次，关掉页面就看不到了；组织仓库需要组织管理员批准这个 token；没权限时 GitHub 会在操作时报 403。': 'Note: the token is shown only once; org repos may need admin approval; GitHub returns 403 when permissions are missing.',
      'token 存在 DSH 的 credential store（记录 dsh-github/token），不会交给浏览器。': 'The token is stored in the DSH credential store (record dsh-github/token) and never sent to the browser.',
      'Token 存在 DSH 的 credential store（记录 dsh-github/token），不会交给浏览器。': 'The token is stored in the DSH credential store (record dsh-github/token) and never sent to the browser.',
      '权限建议：repo + workflow；要读组织仓库再加 read:org。': 'Suggested scopes: repo + workflow; add read:org to read org repos.',
      '同一个 token 与对话里的 github_* 工具共用。': 'The same token is shared with the github_* tools in chat.',
      '超过上限时自动删除最久未访问的缓存文件；关闭磁盘缓存时会自动清理已有缓存；只缓存你浏览过的目录和文件，不会下载整个仓库。': 'Evicts least-recently-used files when over the limit; clearing the disk cache happens automatically when disabled; only directories/files you browsed are cached — never the whole repo.',
      '搜索服务还没生效：这里新增了 host 路由，需要完全退出并重开一次 DSH 后可用（重启后本会话还在）。': 'Search is not active yet — fully quit and reopen DSH once (a new host route was added; this session survives).',
      '还没有加入组织': 'Not in any organization yet',
    }

    const EN_RULES = [
      [/^API 剩余 /, 'API '],
      [/^★ 合计 /, 'Stars '],
      [/^未关 issue /, 'Open issues '],
      [/^已连接 /, 'Connected '],
      [/^来源：/, 'Source: '],
      [/^已用 /, 'Used '],
      [/^共 (.+) 个 · 第 (.+) 页$/, '$1 results · page $2'],
      [/^在 (.+) 新建 Issue$/, 'New issue in $1'],
      [/^请求失败（HTTP (.+)）$/, 'Request failed (HTTP $1)'],
      [/^未连接 GitHub：/, 'Not connected to GitHub: '],
      [/ 个分支$/, ' branches'],
      [/ 个文件$/, ' files'],
      [/ 分钟前$/, ' min ago'],
      [/ 小时前$/, ' hr ago'],
      [/ 天前$/, ' days ago'],
      [/ 个月前$/, ' mo ago'],
      [/ 年前$/, ' yr ago'],
      [/^刚刚$/, 'just now'],
      [/ 条未读$/, ' unread'],
      [/^上次刷新 (.+) · 下次刷新 (.+)$/, 'Updated $1 · next refresh $2'],
      [/^上次刷新 /, 'Updated '],
      [/^通知 (.+) 未读$/, 'Notifications $1 unread'],
      [/ 分钟$/, ' min'],
      [/ 个$/, ''],
      [/ 公开/, ' public'],
      [/ 私有/, ' private'],
      [/ 组织/, ' orgs'],
      [/ 仓$/, ' repos'],
      [/ 仓 /, ' repos '],
    ]

    const tr = (value) => {
      if (LANG !== 'en' || typeof value !== 'string' || !value) return value
      if (Object.prototype.hasOwnProperty.call(EN, value)) return EN[value]
      let out = value
      for (const [pattern, replacement] of EN_RULES) {
        if (pattern.test(out)) out = out.replace(pattern, replacement)
      }
      return out
    }

    const localizeProps = (props) => {
      let next = null
      for (const key of ['placeholder', 'title', 'aria-label', 'alt']) {
        if (typeof props[key] === 'string') {
          const translated = tr(props[key])
          if (translated !== props[key]) {
            next = next || { ...props }
            next[key] = translated
          }
        }
      }
      return next || props
    }

    const h = (type, props, ...children) =>
      React.createElement(
        type,
        props ? localizeProps(props) : props,
        ...children.map((child) => (typeof child === 'string' ? tr(child) : child)),
      )
    const tag = (name) => (props, ...kids) => h(name, props, ...kids)
    const div = tag('div')
    const span = tag('span')
    const button = tag('button')
    const input = tag('input')
    const textarea = tag('textarea')
    const select = tag('select')
    const option = tag('option')

    const API = '/github-console/api'
    const CLIENT_TREE_CACHE = new Map()
    const CLIENT_BRANCH_CACHE = new Map()
    const CLIENT_CACHE_TTL = 2 * 60 * 1000

    const NOTIF = { data: null, loading: false, error: '', subs: new Set(), at: 0 }

    const REFRESH_KEY = 'ghc.refresh.mins'
    const REFRESH = { timer: null, nextAt: 0, subs: new Set() }
    const refreshMinutes = () => {
      try {
        const raw = localStorage.getItem(REFRESH_KEY)
        const value = raw == null ? 60 : Number(raw)
        return Number.isFinite(value) && value > 0 ? value : 0
      } catch (error) {
        return 60
      }
    }
    const refreshSubscribers = () => {
      for (const cb of REFRESH.subs) {
        try { cb() } catch (error) {}
      }
    }
    const scheduleRefresh = () => {
      if (REFRESH.timer) {
        window.clearInterval(REFRESH.timer)
        REFRESH.timer = null
      }
      const minutes = refreshMinutes()
      if (!minutes) {
        REFRESH.nextAt = 0
        return
      }
      REFRESH.nextAt = Date.now() + minutes * 60 * 1000
      REFRESH.timer = window.setInterval(() => {
        REFRESH.nextAt = Date.now() + minutes * 60 * 1000
        refreshSubscribers()
      }, minutes * 60 * 1000)
    }
    const subscribeRefresh = (cb) => {
      REFRESH.subs.add(cb)
      if (!REFRESH.timer) scheduleRefresh()
      return () => {
        REFRESH.subs.delete(cb)
        if (!REFRESH.subs.size && REFRESH.timer) {
          window.clearInterval(REFRESH.timer)
          REFRESH.timer = null
        }
      }
    }
    const refreshNow = () => {
      scheduleRefresh()
      refreshSubscribers()
    }
    const notifySubs = () => {
      for (const cb of NOTIF.subs) {
        try { cb(NOTIF) } catch (error) {}
      }
    }
    const loadNotifications = async (force) => {
      if (NOTIF.loading) return
      if (!force && NOTIF.data && Date.now() - NOTIF.at < 30 * 1000) return
      NOTIF.loading = true
      NOTIF.error = ''
      notifySubs()
      try {
        NOTIF.data = await request('/notifications' + (force ? '?force=1' : ''))
        NOTIF.at = Date.now()
      } catch (error) {
        NOTIF.error = error.message
      } finally {
        NOTIF.loading = false
        notifySubs()
      }
    }
    const subscribeNotif = (cb) => {
      NOTIF.subs.add(cb)
      cb(NOTIF)
      if (!NOTIF.data && !NOTIF.loading) loadNotifications(true)
      return () => { NOTIF.subs.delete(cb) }
    }
    const TAB_ID = 'github-console'

    const CSS = "\n.ghc-root { height: 100%; display: flex; flex-direction: column; overflow: hidden;\n  font-family: inherit; font-size: 12.5px; color: var(--dsw-alias-label-primary, #15181D);\n  background: var(--dsw-alias-bg-base, transparent); }\n.ghc-scroll { flex: 1; overflow: auto; padding: 10px 12px 18px; }\n.ghc-head { display: flex; align-items: center; gap: 9px; padding: 10px 12px; border-bottom: 1px solid var(--dsw-alias-border-l1, #E7E9EE); }\n.ghc-avatar { width: 30px; height: 30px; border-radius: 50%; background: var(--dsw-alias-border-l1, #E7E9EE); flex: none; }\n.ghc-head-main { min-width: 0; flex: 1; }\n.ghc-title { font-weight: 600; font-size: 13px; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.ghc-sub { color: var(--dsw-alias-label-secondary, #5B6270); font-size: 11px; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.ghc-iconbtn { border: 0; background: transparent; color: var(--dsw-alias-label-secondary, #5B6270); cursor: pointer; padding: 4px; border-radius: 6px; display: inline-flex; align-items: center; justify-content: center; }\n.ghc-iconbtn:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.06)); color: var(--dsw-alias-label-primary, #15181D); }\n.ghc-quota { display: flex; align-items: center; gap: 6px; padding: 6px 12px; font-size: 11px; color: var(--dsw-alias-label-secondary, #5B6270); border-bottom: 1px solid var(--dsw-alias-border-l1, #E7E9EE); flex-wrap: wrap; }\n.ghc-quota b { font-weight: 600; color: var(--dsw-alias-label-primary, #15181D); }\n.ghc-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-success-primary, #2E9E6B); display: inline-block; }\n.ghc-dot.off { background: var(--dsw-alias-state-error-primary, #D14343); }\n.ghc-sec { margin-top: 14px; }\n.ghc-sec-title { display: flex; align-items: center; justify-content: space-between; font-size: 11px; font-weight: 600; letter-spacing: .02em; color: var(--dsw-alias-label-secondary, #5B6270); margin-bottom: 7px; }\n.ghc-orgs { display: flex; flex-wrap: wrap; gap: 6px; }\n.ghc-org { display: inline-flex; align-items: center; gap: 5px; padding: 4px 8px 4px 4px; border: 1px solid var(--dsw-alias-border-l1, #E7E9EE); border-radius: 999px; background: transparent; cursor: pointer; color: inherit; font: inherit; }\n.ghc-org:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.05)); }\n.ghc-org img { width: 16px; height: 16px; border-radius: 50%; }\n.ghc-toolbar { display: flex; flex-direction: column; gap: 7px; margin: 8px 0; }\n.ghc-search { width: 100%; box-sizing: border-box; padding: 6px 8px; border-radius: 7px; border: 1px solid var(--dsw-alias-border-l1, #E7E9EE); background: var(--dsw-alias-bg-layer-1, #fff); color: inherit; font: inherit; outline: none; }\n.ghc-search:focus { border-color: var(--dsw-alias-brand-primary, #3E6FE0); }\n.ghc-row { display: flex; gap: 6px; align-items: center; }\n.ghc-select { flex: 1; padding: 5px 6px; border-radius: 7px; border: 1px solid var(--dsw-alias-border-l1, #E7E9EE); background: var(--dsw-alias-bg-layer-1, #fff); color: inherit; font: inherit; }\n.ghc-chips { display: flex; gap: 4px; }\n.ghc-chip { border: 1px solid var(--dsw-alias-border-l1, #E7E9EE); background: transparent; color: var(--dsw-alias-label-secondary, #5B6270); padding: 3px 8px; border-radius: 999px; font: inherit; font-size: 11px; cursor: pointer; }\n.ghc-chip.active { color: var(--dsw-alias-brand-primary, #3E6FE0); border-color: var(--dsw-alias-brand-primary, #3E6FE0); background: rgba(62,111,224,.08); }\n.ghc-repo { display: block; width: 100%; text-align: left; border: 1px solid var(--dsw-alias-border-l1, #E7E9EE); background: transparent; border-radius: 9px; padding: 9px 10px; margin-bottom: 7px; cursor: pointer; color: inherit; font: inherit; }\n.ghc-repo:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.04)); border-color: var(--dsw-alias-border-l2, #D6DAE2); }\n.ghc-repo-top { display: flex; align-items: center; gap: 6px; }\n.ghc-repo-name { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }\n.ghc-badge { font-size: 10px; padding: 1px 5px; border-radius: 4px; border: 1px solid var(--dsw-alias-border-l1, #E7E9EE); color: var(--dsw-alias-label-secondary, #5B6270); flex: none; }\n.ghc-badge.private { color: var(--dsw-alias-state-warn-primary, #B87514); border-color: rgba(184,117,20,.35); }\n.ghc-repo-desc { color: var(--dsw-alias-label-secondary, #5B6270); font-size: 11.5px; margin-top: 3px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }\n.ghc-meta { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 6px; font-size: 11px; color: var(--dsw-alias-label-secondary, #5B6270); }\n.ghc-meta b { font-weight: 600; color: var(--dsw-alias-label-primary, #15181D); }\n.ghc-back { display: inline-flex; align-items: center; gap: 4px; border: 0; background: transparent; color: var(--dsw-alias-label-secondary, #5B6270); font: inherit; font-size: 11.5px; cursor: pointer; padding: 4px 0; }\n.ghc-back:hover { color: var(--dsw-alias-label-primary, #15181D); }\n.ghc-h2 { font-size: 14px; font-weight: 650; margin: 4px 0 2px; overflow-wrap: anywhere; }\n.ghc-desc { color: var(--dsw-alias-label-secondary, #5B6270); font-size: 11.5px; margin: 3px 0 8px; }\n.ghc-pills { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }\n.ghc-pill { display: inline-flex; gap: 4px; align-items: center; font-size: 11px; border: 1px solid var(--dsw-alias-border-l1, #E7E9EE); border-radius: 999px; padding: 3px 8px; color: var(--dsw-alias-label-secondary, #5B6270); }\n.ghc-pill b { color: var(--dsw-alias-label-primary, #15181D); font-weight: 600; }\n.ghc-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }\n.ghc-btn { border: 1px solid var(--dsw-alias-border-l1, #E7E9EE); background: var(--dsw-alias-bg-layer-1, #fff); color: inherit; border-radius: 7px; padding: 5px 9px; font: inherit; font-size: 11.5px; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; }\n.ghc-btn:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.05)); }\n.ghc-btn.primary { background: #3E6FE0; border-color: #3E6FE0; color: #fff; }\n.ghc-btn.primary:hover { filter: brightness(1.05); }\n.ghc-btn:disabled { opacity: .55; cursor: default; }\n.ghc-tabs { display: flex; gap: 2px; border-bottom: 1px solid var(--dsw-alias-border-l1, #E7E9EE); margin-bottom: 8px; }\n.ghc-tab { border: 0; background: transparent; color: var(--dsw-alias-label-secondary, #5B6270); font: inherit; font-size: 12px; padding: 6px 8px; cursor: pointer; border-bottom: 2px solid transparent; }\n.ghc-tab.active { color: var(--dsw-alias-brand-primary, #3E6FE0); border-bottom-color: var(--dsw-alias-brand-primary, #3E6FE0); }\n.ghc-item { border: 1px solid var(--dsw-alias-border-l1, #E7E9EE); border-radius: 8px; padding: 8px 9px; margin-bottom: 6px; }\n.ghc-item-top { display: flex; gap: 6px; align-items: baseline; }\n.ghc-num { color: var(--dsw-alias-label-secondary, #5B6270); font-size: 11px; flex: none; }\n.ghc-item-title { flex: 1; min-width: 0; font-weight: 550; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }\n.ghc-item-title:hover { color: var(--dsw-alias-brand-primary, #3E6FE0); }\n.ghc-item-meta { display: flex; flex-wrap: wrap; gap: 8px; font-size: 11px; color: var(--dsw-alias-label-secondary, #5B6270); margin-top: 4px; align-items: center; }\n.ghc-label { font-size: 10px; border: 1px solid var(--dsw-alias-border-l1, #E7E9EE); padding: 0 5px; border-radius: 999px; }\n.ghc-empty { color: var(--dsw-alias-label-secondary, #5B6270); text-align: center; padding: 26px 8px; font-size: 12px; line-height: 1.7; }\n.ghc-error { margin: 10px 0; padding: 9px 10px; border: 1px solid rgba(209,67,67,.35); background: rgba(209,67,67,.06); color: var(--dsw-alias-state-error-primary, #D14343); border-radius: 8px; font-size: 11.5px; line-height: 1.6; }\n.ghc-loading { color: var(--dsw-alias-label-secondary, #5B6270); text-align: center; padding: 30px 0; font-size: 12px; }\n.ghc-modal-mask { position: fixed; inset: 0; background: rgba(0,0,0,.28); display: flex; align-items: center; justify-content: center; z-index: 60; }\n.ghc-modal { width: min(420px, calc(100vw - 48px)); background: var(--dsw-alias-bg-layer-1, #fff); border-radius: 12px; padding: 15px 16px 13px; box-shadow: 0 18px 48px rgba(0,0,0,.24); }\n.ghc-modal h3 { margin: 0 0 10px; font-size: 14px; }\n.ghc-field { margin-bottom: 9px; }\n.ghc-field > label { display: block; font-size: 11px; color: var(--dsw-alias-label-secondary, #5B6270); margin-bottom: 3px; }\n.ghc-input, .ghc-textarea { width: 100%; box-sizing: border-box; border: 1px solid var(--dsw-alias-border-l1, #E7E9EE); border-radius: 7px; padding: 6px 8px; font: inherit; background: var(--dsw-alias-bg-layer-1, #fff); color: inherit; }\n.ghc-textarea { min-height: 76px; resize: vertical; }\n.ghc-check { display: flex; align-items: center; gap: 6px; font-size: 12px; }\n.ghc-modal-actions { display: flex; justify-content: flex-end; gap: 7px; margin-top: 12px; }\n.ghc-toast { position: sticky; bottom: 8px; margin: 8px 0 0; padding: 7px 9px; border-radius: 8px; font-size: 11.5px; border: 1px solid var(--dsw-alias-border-l1, #E7E9EE); background: var(--dsw-alias-bg-layer-1, #fff); color: inherit; box-shadow: 0 6px 18px rgba(0,0,0,.12); white-space: pre-wrap; }\n.ghc-toast.err { border-color: rgba(209,67,67,.35); color: var(--dsw-alias-state-error-primary, #D14343); }\n.ghc-run-ok { color: var(--dsw-alias-state-success-primary, #2E9E6B); }\n.ghc-run-bad { color: var(--dsw-alias-state-error-primary, #D14343); }\n.ghc-run-run { color: var(--dsw-alias-state-warn-primary, #B87514); }\n.ghc-muted { color: var(--dsw-alias-label-secondary, #5B6270); }\n"

    const CAP_CSS = "\n.ghc-cap, .ghc-cap * { -webkit-app-region: no-drag; app-region: no-drag; }\n.ghc-cap { position: fixed; right: 14px; bottom: 86px; z-index: 55; font-family: inherit; font-size: 12px; color: var(--dsw-alias-label-primary, #15181D); }\n.ghc-cap-pill { display: flex; align-items: center; gap: 6px; background: var(--dsw-alias-bg-layer-1, #fff); border: 1px solid var(--dsw-alias-border-l1, #E7E9EE); border-radius: 999px; padding: 5px 10px 5px 7px; box-shadow: 0 6px 18px rgba(0,0,0,.16); cursor: pointer; }\n.ghc-cap-pill:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.05)); }\n.ghc-cap-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-success-primary, #2E9E6B); }\n.ghc-cap-card { width: 288px; background: var(--dsw-alias-bg-layer-2, #fff); border: 1px solid var(--dsw-alias-border-l1, #E7E9EE); border-radius: 12px; box-shadow: 0 16px 40px rgba(0,0,0,.24); padding: 10px 11px; }\n.ghc-cap-head { display: flex; align-items: center; gap: 7px; }\n.ghc-cap-name { flex: 1; min-width: 0; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.ghc-cap-x { border: 0; background: transparent; color: var(--dsw-alias-label-secondary, #5B6270); cursor: pointer; padding: 2px 4px; border-radius: 5px; font: inherit; }\n.ghc-cap-x:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.06)); }\n.ghc-cap-stats { display: flex; gap: 6px; margin: 8px 0; }\n.ghc-cap-stat { flex: 1; border: 1px solid var(--dsw-alias-border-l1, #E7E9EE); border-radius: 8px; padding: 5px 6px; text-align: center; }\n.ghc-cap-stat b { display: block; font-size: 13px; }\n.ghc-cap-stat span { color: var(--dsw-alias-label-secondary, #5B6270); font-size: 10px; }\n.ghc-cap-sec { font-size: 10px; color: var(--dsw-alias-label-secondary, #5B6270); font-weight: 600; margin: 8px 0 5px; }\n.ghc-cap-repo { display: flex; align-items: center; gap: 6px; width: 100%; text-align: left; border: 1px solid transparent; background: transparent; border-radius: 7px; padding: 4px 6px; cursor: pointer; color: inherit; font: inherit; }\n.ghc-cap-repo:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.05)); }\n.ghc-cap-repo-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghc-cap-repo-meta { color: var(--dsw-alias-label-secondary, #5B6270); font-size: 10.5px; flex: none; }\n.ghc-cap-actions { display: flex; gap: 5px; margin-top: 8px; }\n.ghc-cap-actions .ghc-btn { flex: 1; justify-content: center; }\n.ghc-cap-err { color: var(--dsw-alias-state-error-primary, #D14343); font-size: 10.5px; margin-top: 6px; }\n"

    const THEME_CSS = "\n:root { --ghc-blue: #4F7CF7; --ghc-blue-2: #6E8CFF; --ghc-green: #2DA44E; --ghc-amber: #D29922; --ghc-purple: #8250DF; --ghc-red: #D14343; }\n.ghc-root { background: linear-gradient(180deg, rgba(79,124,247,.06), transparent 160px), var(--dsw-alias-bg-base, transparent); }\n.ghc-head { background: linear-gradient(180deg, rgba(79,124,247,.10), transparent); }\n.ghc-avatar { box-shadow: 0 0 0 2px rgba(79,124,247,.35), 0 2px 8px rgba(0,0,0,.18); }\n.ghc-title { letter-spacing: .1px; }\n.ghc-quota { background: linear-gradient(90deg, rgba(79,124,247,.12), rgba(45,164,78,.06) 60%, transparent); }\n.ghc-quota b { color: var(--ghc-blue); }\n.ghc-sec-title { justify-content: flex-start; gap: 6px; }\n.ghc-sec-title::before { content: ''; width: 3px; height: 11px; border-radius: 2px; background: linear-gradient(180deg, var(--ghc-blue), var(--ghc-purple)); display: inline-block; }\n.ghc-sec-title > span:last-child { margin-left: auto; }\n.ghc-org { background: rgba(79,124,247,.10); border-color: rgba(79,124,247,.28); }\n.ghc-org:hover { background: rgba(79,124,247,.18); border-color: rgba(79,124,247,.5); }\n.ghc-search, .ghc-select { background: var(--dsw-alias-bg-layer-1, #fff); border-color: rgba(127,127,127,.2); }\n.ghc-search:focus { border-color: var(--ghc-blue); box-shadow: 0 0 0 3px rgba(79,124,247,.16); }\n.ghc-chip { border-color: rgba(127,127,127,.22); }\n.ghc-chip.active { color: var(--ghc-blue); border-color: var(--ghc-blue); background: rgba(79,124,247,.14); }\n.ghc-repo { position: relative; background: var(--dsw-alias-bg-layer-1, #fff); border-color: rgba(127,127,127,.16); transition: transform .12s ease, border-color .12s ease, box-shadow .12s ease; overflow: hidden; }\n.ghc-repo::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: linear-gradient(180deg, var(--ghc-blue), var(--ghc-purple)); opacity: 0; transition: opacity .12s ease; }\n.ghc-repo:hover { border-color: rgba(79,124,247,.45); transform: translateY(-1px); box-shadow: 0 6px 16px rgba(0,0,0,.14); }\n.ghc-repo:hover::before { opacity: 1; }\n.ghc-badge { background: rgba(127,127,127,.10); border-color: rgba(127,127,127,.2); }\n.ghc-badge.private { color: var(--ghc-amber); border-color: rgba(210,153,34,.4); background: rgba(210,153,34,.12); }\n.ghc-meta span:nth-child(1) b { color: var(--ghc-amber); }\n.ghc-meta span:nth-child(3) b { color: var(--ghc-green); }\n.ghc-pill { background: rgba(79,124,247,.08); border-color: rgba(79,124,247,.22); }\n.ghc-pill b { color: var(--ghc-blue); }\n.ghc-btn { background: var(--dsw-alias-bg-layer-1, #fff); }\n.ghc-btn:hover { border-color: rgba(79,124,247,.4); background: rgba(79,124,247,.08); }\n.ghc-btn.primary { background: linear-gradient(180deg, var(--ghc-blue-2), var(--ghc-blue)); border-color: transparent; color: #fff; box-shadow: 0 3px 10px rgba(79,124,247,.35); }\n.ghc-btn.primary:hover { filter: brightness(1.06); }\n.ghc-tabs { gap: 4px; }\n.ghc-tab { border-radius: 7px 7px 0 0; }\n.ghc-tab:hover { background: rgba(79,124,247,.08); color: var(--ghc-blue); }\n.ghc-tab.active { color: var(--ghc-blue); border-bottom-color: var(--ghc-blue); background: rgba(79,124,247,.08); }\n.ghc-item { background: var(--dsw-alias-bg-layer-1, #fff); border-color: rgba(127,127,127,.16); }\n.ghc-run-ok { color: var(--ghc-green); }\n.ghc-run-bad { color: var(--ghc-red); }\n.ghc-run-run { color: var(--ghc-amber); }\n.ghc-label { background: rgba(127,127,127,.10); border-color: rgba(127,127,127,.2); }\n.ghc-modal { border: 1px solid rgba(79,124,247,.25); }\n.ghc-modal h3 { display: flex; align-items: center; gap: 6px; }\n.ghc-modal h3::before { content: ''; width: 4px; height: 14px; border-radius: 2px; background: linear-gradient(180deg, var(--ghc-blue), var(--ghc-purple)); }\n.ghc-cap-pill { background: linear-gradient(135deg, rgba(79,124,247,.22), rgba(130,80,223,.12)), var(--dsw-alias-bg-layer-1, #fff); border-color: rgba(79,124,247,.4); }\n.ghc-cap-pill:hover { background: linear-gradient(135deg, rgba(79,124,247,.3), rgba(130,80,223,.18)), var(--dsw-alias-bg-layer-1, #fff); }\n.ghc-cap-card { border-color: rgba(79,124,247,.3); background: var(--dsw-alias-bg-layer-2, #fff); }\n.ghc-cap-head { padding: 2px 2px 8px; border-bottom: 1px solid rgba(127,127,127,.14); margin-bottom: 2px; }\n.ghc-cap-stat { background: linear-gradient(180deg, rgba(79,124,247,.10), transparent); border-color: rgba(79,124,247,.18); }\n.ghc-cap-stat b { color: var(--ghc-blue); }\n.ghc-cap-repo:hover { background: rgba(79,124,247,.10); }\n.ghc-cap-actions .ghc-btn.primary { flex: 1; }\n"

    const BUTTON_CSS = "\n.ghc-btn { border-color: rgba(127,127,127,.3); background: rgba(127,127,127,.10); transition: background .12s ease, border-color .12s ease, color .12s ease, transform .08s ease; }\n.ghc-btn:hover { border-color: rgba(79,124,247,.55); background: rgba(79,124,247,.16); color: var(--ghc-blue); }\n.ghc-btn:active { transform: translateY(1px); }\n.ghc-btn.blue { background: rgba(79,124,247,.16); border-color: rgba(79,124,247,.42); color: var(--ghc-blue); }\n.ghc-btn.blue:hover { background: rgba(79,124,247,.26); }\n.ghc-btn.green { background: rgba(45,164,78,.14); border-color: rgba(45,164,78,.4); color: var(--ghc-green); }\n.ghc-btn.green:hover { background: rgba(45,164,78,.24); }\n.ghc-btn.amber { background: rgba(210,153,34,.14); border-color: rgba(210,153,34,.42); color: var(--ghc-amber); }\n.ghc-btn.amber:hover { background: rgba(210,153,34,.24); }\n.ghc-btn.purple { background: linear-gradient(180deg, #9B6BFF, #8250DF); border-color: transparent; color: #fff; box-shadow: 0 3px 10px rgba(130,80,223,.35); }\n.ghc-btn.purple:hover { filter: brightness(1.07); color: #fff; }\n.ghc-btn.danger { color: var(--ghc-red); border-color: rgba(209,67,67,.4); background: rgba(209,67,67,.12); }\n.ghc-btn.danger:hover { background: rgba(209,67,67,.2); }\n.ghc-btn.small { padding: 2px 7px; font-size: 10.5px; }\n.ghc-iconbtn:hover { background: rgba(79,124,247,.16); color: var(--ghc-blue); }\n.ghc-tab.active { background: rgba(79,124,247,.12); }\n.ghc-cap-actions .ghc-btn.primary { flex: 1; }\n"

    const VIVID_CSS = "\n.ghc-btn { font-weight: 500; letter-spacing: .1px; }\n.ghc-btn.primary, .ghc-btn.purple {\n  background: linear-gradient(135deg, #B18CFF 0%, #8250DF 45%, #6D28D9 100%);\n  border-color: transparent;\n  color: #fff;\n  box-shadow: 0 6px 18px rgba(124,58,237,.45), inset 0 1px 0 rgba(255,255,255,.28);\n}\n.ghc-btn.primary:hover, .ghc-btn.purple:hover {\n  transform: translateY(-1px);\n  box-shadow: 0 10px 26px rgba(124,58,237,.6), inset 0 1px 0 rgba(255,255,255,.35);\n  filter: brightness(1.06);\n}\n.ghc-btn.blue {\n  background: linear-gradient(135deg, rgba(110,140,255,.38), rgba(79,124,247,.16));\n  border-color: rgba(130,160,255,.75);\n  box-shadow: 0 0 0 1px rgba(79,124,247,.12), inset 0 1px 0 rgba(255,255,255,.12);\n}\n.ghc-btn.blue:hover {\n  background: linear-gradient(135deg, rgba(110,140,255,.55), rgba(79,124,247,.28));\n  box-shadow: 0 4px 14px rgba(79,124,247,.45), inset 0 1px 0 rgba(255,255,255,.2);\n  transform: translateY(-1px);\n}\n.ghc-btn.green {\n  background: linear-gradient(135deg, rgba(45,164,78,.34), rgba(45,164,78,.14));\n  border-color: rgba(70,190,110,.7);\n  box-shadow: 0 0 0 1px rgba(45,164,78,.12), inset 0 1px 0 rgba(255,255,255,.1);\n}\n.ghc-btn.green:hover {\n  background: linear-gradient(135deg, rgba(45,164,78,.5), rgba(45,164,78,.24));\n  box-shadow: 0 4px 14px rgba(45,164,78,.4);\n  transform: translateY(-1px);\n}\n.ghc-btn.amber {\n  background: linear-gradient(135deg, rgba(210,153,34,.32), rgba(210,153,34,.12));\n  border-color: rgba(230,175,60,.7);\n  box-shadow: 0 0 0 1px rgba(210,153,34,.12), inset 0 1px 0 rgba(255,255,255,.1);\n}\n.ghc-btn.amber:hover {\n  background: linear-gradient(135deg, rgba(210,153,34,.48), rgba(210,153,34,.22));\n  box-shadow: 0 4px 14px rgba(210,153,34,.38);\n  transform: translateY(-1px);\n}\n.ghc-btn.danger {\n  background: linear-gradient(135deg, rgba(209,67,67,.3), rgba(209,67,67,.12));\n  border-color: rgba(230,90,90,.7);\n}\n.ghc-btn.danger:hover { box-shadow: 0 3px 12px rgba(209,67,67,.35); }\n.ghc-iconbtn:hover {\n  background: linear-gradient(135deg, rgba(110,140,255,.3), rgba(124,58,237,.2));\n  color: #B9C8FF;\n  box-shadow: 0 0 12px rgba(79,124,247,.35);\n}\n.ghc-iconbtn { border-radius: 8px; transition: background .12s ease, color .12s ease, box-shadow .12s ease; }\n.ghc-tab.active { text-shadow: 0 0 12px rgba(79,124,247,.65); }\n.ghc-sec-title::before { box-shadow: 0 0 8px rgba(130,80,223,.7); }\n.ghc-cap-pill {\n  box-shadow: 0 6px 20px rgba(124,58,237,.38), inset 0 1px 0 rgba(255,255,255,.12);\n}\n.ghc-cap-pill:hover {\n  box-shadow: 0 10px 26px rgba(124,58,237,.5), inset 0 1px 0 rgba(255,255,255,.2);\n  transform: translateY(-1px);\n}\n.ghc-cap-card {\n  box-shadow: 0 18px 46px rgba(0,0,0,.3), 0 0 0 1px rgba(124,58,237,.18), inset 0 1px 0 rgba(255,255,255,.05);\n}\n.ghc-repo:hover { box-shadow: 0 10px 24px rgba(79,124,247,.25); }\n.ghc-org:hover { box-shadow: 0 0 14px rgba(79,124,247,.35); }\n.ghc-card, .ghc-btn, .ghc-cap-pill { transition: transform .12s ease, box-shadow .16s ease, background .16s ease, filter .12s ease; }\n"

    const HEAD_CSS = "\n.ghc-head {\n  background: linear-gradient(120deg, #3E6FE0 0%, #6A5AF9 52%, #8250DF 100%);\n  border-bottom-color: transparent;\n  box-shadow: 0 8px 22px rgba(62,111,224,.38), inset 0 -1px 0 rgba(255,255,255,.18);\n  position: relative;\n}\n.ghc-head::after {\n  content: '';\n  position: absolute; left: 0; right: 0; bottom: 0; height: 1px;\n  background: linear-gradient(90deg, transparent, rgba(255,255,255,.55), transparent);\n}\n.ghc-head .ghc-title { color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.18); }\n.ghc-head .ghc-sub { color: rgba(255,255,255,.82); }\n.ghc-head .ghc-iconbtn { color: rgba(255,255,255,.9); }\n.ghc-head .ghc-iconbtn:hover { background: rgba(255,255,255,.2); color: #fff; box-shadow: 0 0 0 1px rgba(255,255,255,.25); }\n.ghc-head .ghc-avatar { box-shadow: 0 0 0 2px rgba(255,255,255,.75), 0 2px 8px rgba(0,0,0,.25); }\n.ghc-quota { border-bottom-color: rgba(127,127,127,.14); }\n"

    const SEARCHBAR_CSS = "\n.ghc-searchbar { display: flex; align-items: center; gap: 6px; padding: 8px 10px; border-bottom: 1px solid rgba(127,127,127,.16); background: linear-gradient(180deg, rgba(79,124,247,.14), rgba(79,124,247,.02)); color: var(--ghc-blue); }\n.ghc-searchbar-input { flex: 1; min-width: 0; border: 1px solid rgba(127,127,127,.3); border-radius: 8px; padding: 6px 9px; background: var(--dsw-alias-bg-layer-1, #fff); color: var(--dsw-alias-label-primary, #15181D); font: inherit; outline: none; transition: border-color .12s ease, box-shadow .12s ease; }\n.ghc-searchbar-input::placeholder { color: var(--dsw-alias-label-secondary, #5B6270); }\n.ghc-searchbar-input:focus { border-color: var(--ghc-blue); box-shadow: 0 0 0 3px rgba(79,124,247,.2); }\n.ghc-searchbar-type { flex: none; border: 1px solid rgba(127,127,127,.3); border-radius: 8px; padding: 5px 4px; background: var(--dsw-alias-bg-layer-1, #fff); color: var(--dsw-alias-label-primary, #15181D); font: inherit; font-size: 11px; }\n.ghc-searchbar .ghc-btn { flex: none; }\n"

    const FILE_CSS = "\n.ghc-badge.public { color: var(--ghc-green); border-color: rgba(45,164,78,.45); background: rgba(45,164,78,.14); }\n.ghc-crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 2px; font-size: 11.5px; margin-bottom: 6px; }\n.ghc-file { display: flex; align-items: center; gap: 7px; width: 100%; text-align: left; border: 1px solid rgba(127,127,127,.18); background: var(--dsw-alias-bg-layer-1, #fff); border-radius: 8px; padding: 6px 9px; margin-bottom: 4px; color: inherit; font: inherit; cursor: pointer; transition: background .12s ease, border-color .12s ease; }\n.ghc-file:hover { border-color: rgba(79,124,247,.5); background: rgba(79,124,247,.1); }\n.ghc-file-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghc-file-size { color: var(--dsw-alias-label-secondary, #5B6270); font-size: 10.5px; }\n.ghc-file-head { display: flex; align-items: center; gap: 7px; margin: 6px 0; }\n.ghc-code { background: var(--dsw-alias-bg-layer-1, #fff); border: 1px solid rgba(127,127,127,.2); border-radius: 10px; padding: 10px 12px; overflow: auto; max-height: 460px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; line-height: 1.55; white-space: pre; tab-size: 2; }\n"

    const ACTIONSBAR_CSS = "\n.ghc-actions-bar { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 10px; border-bottom: 1px solid rgba(127,127,127,.14); background: linear-gradient(180deg, rgba(79,124,247,.08), transparent); }\n.ghc-actions-bar .ghc-btn { flex: none; }\n"

    const SPLIT_CSS = "\n.ghc-split { display: flex; gap: 8px; align-items: flex-start; }\n.ghc-split-left { width: 200px; flex: none; max-height: 520px; overflow: auto; padding-right: 6px; border-right: 1px solid rgba(127,127,127,.16); }\n.ghc-split-right { flex: 1; min-width: 0; } .ghc-split.single .ghc-split-right { display: none; } .ghc-split.single .ghc-split-left { width: 100%; border-right: 0; max-height: none; }\n.ghc-file.active { border-color: var(--ghc-blue); background: rgba(79,124,247,.16); }\n"

    const SETTINGS_CSS = "\n.ghc-settings { display: flex; flex-direction: column; gap: 10px; }\n.ghc-card { border: 1px solid rgba(127,127,127,.18); border-radius: 12px; padding: 10px 12px; background: var(--dsw-alias-bg-layer-1, #fff); }\n.ghc-card-title { font-size: 12px; font-weight: 700; margin-bottom: 6px; }\n.ghc-field { display: flex; align-items: center; gap: 8px; padding: 7px 0; border-top: 1px solid rgba(127,127,127,.1); }\n.ghc-field:first-of-type { border-top: 0; }\n.ghc-field-label { width: 96px; flex: none; font-size: 11.5px; color: var(--dsw-alias-label-secondary, #5B6270); }\n.ghc-field-body { flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; } .ghc-field-body .ghc-input { flex: 1 1 160px; min-width: 0; }\n.ghc-hint { font-size: 10.5px; color: var(--dsw-alias-label-secondary, #5B6270); line-height: 1.7; margin-top: 6px; }\n.ghc-details { margin-top: 6px; }\n.ghc-details summary { cursor: pointer; font-size: 11px; color: var(--ghc-blue); }\n.ghc-details-body { font-size: 10.5px; color: var(--dsw-alias-label-secondary, #5B6270); line-height: 1.8; margin-top: 4px; }\n"

    const NOTIF_CSS = "\n.ghc-head-row { display: flex; align-items: center; gap: 8px; margin: 4px 0 8px; }\n.ghc-head-actions { margin-left: auto; display: flex; gap: 6px; }\n.ghc-notif { display: flex; align-items: flex-start; gap: 8px; border: 1px solid rgba(127,127,127,.16); border-radius: 9px; padding: 8px 9px; margin-bottom: 6px; background: var(--dsw-alias-bg-layer-1, #fff); }\n.ghc-notif.unread { border-color: rgba(79,124,247,.45); background: rgba(79,124,247,.08); }\n.ghc-notif-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--ghc-blue); margin-top: 4px; flex: none; }\n.ghc-notif-dot.read { background: rgba(127,127,127,.4); }\n.ghc-notif-main { flex: 1; min-width: 0; }\n.ghc-notif-title { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }\n.ghc-notif-title:hover { color: var(--ghc-blue); }\n.ghc-notif-meta { font-size: 10.5px; color: var(--dsw-alias-label-secondary, #5B6270); margin-top: 3px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ghc-bell-badge { position: absolute; top: -2px; right: -2px; min-width: 13px; height: 13px; padding: 0 3px; border-radius: 999px; background: var(--ghc-red); color: #fff; font-size: 9px; line-height: 13px; text-align: center; }\n.ghc-cap-unread { font-size: 9.5px; color: #fff; background: var(--ghc-red); border: 0; border-radius: 999px; padding: 1px 5px; cursor: default; }\n.ghc-cap-unread[title] { cursor: pointer; }\n"

    const CAPMETA_CSS = ".ghc-cap-meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 8px; font-size: 10px; color: var(--dsw-alias-label-secondary, #5B6270); margin: 6px 2px 0; }\n.ghc-cap-meta span { white-space: nowrap; }\n"

    const TOPICS_CSS = ".ghc-topics { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 5px; }\n.ghc-topics.detail { margin-bottom: 10px; }\n.ghc-topic { font-size: 9.5px; padding: 0 6px; border-radius: 999px; background: rgba(79,124,247,.12); border: 1px solid rgba(79,124,247,.28); color: var(--ghc-blue); line-height: 15px; }\n"

    const HEADTIMER_CSS = ".ghc-head-timer { font-size: 10px; color: rgba(255,255,255,.9); background: rgba(255,255,255,.16); border: 1px solid rgba(255,255,255,.22); border-radius: 999px; padding: 2px 7px; white-space: nowrap; flex: none; }\n"

    const BELL_CSS = ".ghc-iconbtn.has-badge svg { position: relative; z-index: 2; }\n.ghc-bell-badge { position: absolute; top: -3px; right: -5px; min-width: 14px; height: 14px; padding: 0 2px; box-sizing: border-box; border-radius: 999px; background: var(--ghc-red); color: #fff; font-size: 8px; line-height: 14px; font-weight: 600; text-align: center; z-index: 1; box-shadow: 0 0 0 1.5px rgba(62,111,224,.95); }\n"

    const HEADICON_CSS = ".ghc-head .ghc-iconbtn { padding: 5px; }\n.ghc-head .ghc-iconbtn svg { width: 19px; height: 19px; }\n"

    const ensureStyles = () => {
      let style = document.getElementById('ghc-style')
      if (!style) {
        style = document.createElement('style')
        style.id = 'ghc-style'
        document.head.appendChild(style)
      }
      style.textContent = CSS + CAP_CSS + THEME_CSS + BUTTON_CSS + VIVID_CSS + HEAD_CSS + SEARCHBAR_CSS + FILE_CSS + ACTIONSBAR_CSS + SPLIT_CSS + SETTINGS_CSS + NOTIF_CSS + CAPMETA_CSS + TOPICS_CSS + HEADTIMER_CSS + BELL_CSS + HEADICON_CSS
    }

    const fmtNum = (n) => (typeof n === 'number' ? (n >= 10000 ? (n / 1000).toFixed(1) + 'k' : String(n)) : '—')
    const topicsRow = (repo, limit, extraClass) =>
      repo && repo.topics && repo.topics.length
        ? h('div', { className: 'ghc-topics' + (extraClass ? ' ' + extraClass : '') },
            repo.topics.slice(0, limit || 4).map((topic) => h('span', { key: topic, className: 'ghc-topic' }, topic)),
          )
        : null

    const fmtSize = (n) => {
      if (n === 0) return '0 B'
      if (!n) return ''
      if (n < 1024) return n + ' B'
      if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB'
      return (n / 1048576).toFixed(1) + ' MB'
    }

    const relTime = (iso) => {
      if (!iso) return ''
      const t = new Date(iso).getTime()
      if (!Number.isFinite(t)) return ''
      const diff = Date.now() - t
      const min = Math.floor(diff / 60000)
      if (min < 1) return '刚刚'
      if (min < 60) return min + ' 分钟前'
      const hour = Math.floor(min / 60)
      if (hour < 24) return hour + ' 小时前'
      const day = Math.floor(hour / 24)
      if (day < 30) return day + ' 天前'
      const month = Math.floor(day / 30)
      if (month < 12) return month + ' 个月前'
      return Math.floor(month / 12) + ' 年前'
    }

    const openExternal = (url) => {
      if (!url) return
      try {
        window.open(url, '_blank', 'noopener')
      } catch (error) {
        /* ignore */
      }
    }

    const request = async (path, init) => {
      const response = await fetch(API + path, {
        ...init,
        headers: { 'content-type': 'application/json', ...((init && init.headers) || {}) },
      })
      let data = null
      try {
        data = await response.json()
      } catch (error) {
        data = null
      }
      if (!response.ok || !data || data.ok === false) {
        const issue = (data && data.error) || {}
        const error = new Error(issue.message || '请求失败（HTTP ' + response.status + '）')
        error.code = issue.code || 'HTTP_' + response.status
        throw error
      }
      return data
    }

    const Icon = ({ name, size = 14 }) => {
      const common = { width: size, height: size, viewBox: '0 0 16 16', fill: 'currentColor', 'aria-hidden': 'true' }
      switch (name) {
        case 'refresh':
          return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
            h('path', { d: 'M20 11a8 8 0 1 0-2.34 5.66' }),
            h('path', { d: 'M20 4v7h-7' }),
          )
        case 'gear':
          return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', 'aria-hidden': 'true' },
            h('path', { d: 'M4 7h16M4 12h16M4 17h16' }),
            h('circle', { cx: 9, cy: 7, r: 2, fill: 'currentColor', stroke: 'none' }),
            h('circle', { cx: 15, cy: 12, r: 2, fill: 'currentColor', stroke: 'none' }),
            h('circle', { cx: 8, cy: 17, r: 2, fill: 'currentColor', stroke: 'none' }),
          )
        case 'back':
          return h('svg', common, h('path', { d: 'M9.8 3.3 5.1 8l4.7 4.7 1.06-1.06L7.2 8l3.66-3.64L9.8 3.3Z' }))
        case 'star':
          return h('svg', common, h('path', { d: 'm8 1.8 1.9 3.85 4.25.62-3.07 3 .72 4.23L8 11.5l-3.8 2 .72-4.23-3.07-3 4.25-.62L8 1.8Z' }))
        case 'ext':
          return h('svg', common, h('path', { d: 'M6.5 2H2v12h12V9.5h-1.5V12.5h-9v-9H6.5V2Z' }), h('path', { d: 'M9 2h5v5h-1.5V4.56L7.53 9.53 6.47 8.47 11.44 3.5H9V2Z' }))
        case 'issue':
          return h('svg', common, h('circle', { cx: 8, cy: 8, r: 6, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5 }), h('circle', { cx: 8, cy: 8, r: 1.6 }))
        case 'bell':
          return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
            h('path', { d: 'M6 9.5a6 6 0 0 1 12 0c0 4 1.4 5.4 2 6H4c.6-.6 2-2 2-6Z' }),
            h('path', { d: 'M9.8 19a2.2 2.2 0 0 0 4.4 0' }),
          )
        case 'minus':
          return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', 'aria-hidden': 'true' },
            h('path', { d: 'M5 12h14' }),
          )
        case 'folder':
          return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinejoin: 'round', 'aria-hidden': 'true' },
            h('path', { d: 'M3.5 6.5A1.5 1.5 0 0 1 5 5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 18.5H5A1.5 1.5 0 0 1 3.5 17V6.5Z' }),
          )
        case 'file':
          return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinejoin: 'round', 'aria-hidden': 'true' },
            h('path', { d: 'M6 3.5h7l5 5V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20V3.5Z' }),
            h('path', { d: 'M13 3.5V9h5' }),
          )
        case 'branch':
          return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', 'aria-hidden': 'true' },
            h('circle', { cx: 7, cy: 6, r: 2.2 }),
            h('circle', { cx: 7, cy: 18, r: 2.2 }),
            h('circle', { cx: 17, cy: 9, r: 2.2 }),
            h('path', { d: 'M7 8.2v7.6M17 11.2c0 3-2.6 4.2-5.6 4.2H9.2' }),
          )
        case 'search':
          return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', 'aria-hidden': 'true' },
            h('circle', { cx: 11, cy: 11, r: 6.5 }),
            h('path', { d: 'm16 16 4.5 4.5' }),
          )
        default:
          return null
      }
    }

    function GuideIcon(props) {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'currentColor', 'aria-hidden': 'true', ...props },
        h('path', { d: 'M8 .8a7.2 7.2 0 0 0-2.28 14.03c.36.07.5-.16.5-.35v-1.2c-2 .43-2.42-.97-2.42-.97-.33-.83-.8-1.05-.8-1.05-.66-.45.05-.44.05-.44.72.05 1.1.74 1.1.74.65 1.1 1.7.78 2.12.6.06-.47.25-.78.46-.96-1.6-.18-3.28-.8-3.28-3.55 0-.79.28-1.43.74-1.94-.07-.18-.32-.9.07-1.9 0 0 .6-.19 1.98.74a6.9 6.9 0 0 1 3.6 0c1.37-.93 1.97-.74 1.97-.74.4 1 .15 1.72.07 1.9.46.5.74 1.15.74 1.94 0 2.76-1.69 3.36-3.3 3.54.26.22.49.66.49 1.34v1.98c0 .2.13.43.5.35A7.2 7.2 0 0 0 8 .8Z' }))
    }

    const Avatar = ({ src, login, size = 18 }) =>
      src ? h('img', { src, alt: login || '', style: { width: size, height: size, borderRadius: '50%' } }) : null

    const Modal = ({ title, children, onClose, onOk, okText, busy }) =>
      h('div', { className: 'ghc-modal-mask', onClick: onClose },
        h('div', { className: 'ghc-modal', onClick: (e) => e.stopPropagation() },
          h('h3', null, title),
          children,
          h('div', { className: 'ghc-modal-actions' },
            h('button', { className: 'ghc-btn', onClick: onClose }, '取消'),
            onOk ? h('button', { className: 'ghc-btn primary', onClick: onOk, disabled: busy }, busy ? '处理中…' : okText || '确定') : null,
          ),
        ),
      )

    function SearchView({ query, type, setType, onSearch, results, total, page, loading, error, onOpenRepo, onLoadMore }) {
      const tabs = [['repositories', '仓库'], ['issues', 'Issues'], ['users', '用户'], ['code', '代码']]
      const retry = () => onSearch(query, 1, type)

      const repoRow = (repo) =>
        h('button', { key: repo.fullName, className: 'ghc-repo', onClick: () => onOpenRepo(repo.fullName) },
          h('div', { className: 'ghc-repo-top' },
            span({ className: 'ghc-repo-name' }, repo.fullName),
            repo.private ? span({ className: 'ghc-badge private' }, '私有') : span({ className: 'ghc-badge public' }, '公开'),
            repo.archived ? span({ className: 'ghc-badge' }, '归档') : null,
          ),
          repo.description ? h('div', { className: 'ghc-repo-desc' }, repo.description) : null,
          topicsRow(repo),
          h('div', { className: 'ghc-meta' },
            span(null, '★ ', h('b', null, fmtNum(repo.stars))),
            span(null, 'fork ', h('b', null, fmtNum(repo.forks))),
            span(null, 'issue ', h('b', null, fmtNum(repo.openIssues))),
            repo.language ? span(null, repo.language) : null,
            span(null, relTime(repo.pushedAt || repo.updatedAt)),
          ),
        )

      const issueRow = (it) =>
        h('div', { key: it.repo + '#' + it.number, className: 'ghc-item' },
          h('div', { className: 'ghc-item-top' },
            span({ className: 'ghc-num' }, (it.isPull ? 'PR ' : '#') + it.number),
            span({ className: 'ghc-item-title', onClick: () => openExternal(it.htmlUrl), title: it.title }, it.title),
          ),
          h('div', { className: 'ghc-item-meta' },
            span({ className: 'ghc-link', onClick: () => openExternal('https://github.com/' + it.repo) }, it.repo),
            span({ className: 'ghc-label' }, it.state),
            it.comments ? span(null, '评论 ' + it.comments) : null,
            span(null, relTime(it.updatedAt)),
          ),
        )

      const userRow = (it) =>
        h('button', { key: it.login, className: 'ghc-repo', onClick: () => openExternal(it.htmlUrl) },
          h('div', { className: 'ghc-repo-top' },
            h('img', { src: it.avatarUrl, alt: it.login, style: { width: 20, height: 20, borderRadius: '50%' } }),
            span({ className: 'ghc-repo-name' }, it.login),
            span({ className: 'ghc-badge' }, it.type || 'user'),
          ),
        )

      const codeRow = (it) =>
        h('div', { key: it.repo + ':' + it.path, className: 'ghc-item' },
          h('div', { className: 'ghc-item-top' },
            span({ className: 'ghc-item-title', onClick: () => openExternal(it.htmlUrl), title: it.path }, it.name || it.path),
          ),
          h('div', { className: 'ghc-item-meta' },
            span({ className: 'ghc-muted' }, it.path),
            it.repo ? span({ className: 'ghc-link', onClick: () => openExternal('https://github.com/' + it.repo) }, it.repo) : null,
          ),
        )

      const list = type === 'repositories'
        ? results.map(repoRow)
        : type === 'issues'
          ? results.map(issueRow)
          : type === 'users'
            ? results.map(userRow)
            : results.map(codeRow)

      return div(null,
        h('div', { className: 'ghc-tabs' },
          tabs.map(([key, label]) =>
            h('button', {
              key,
              className: 'ghc-tab' + (type === key ? ' active' : ''),
              onClick: () => { setType(key); onSearch(query, 1, key) },
            }, label),
          ),
        ),
        error ? div({ className: 'ghc-error' }, error) : null,
        loading && !results.length ? h('div', { className: 'ghc-loading' }, '搜索中…') : null,
        (type === 'repositories' ? results.length : results.length) ? list : null,
        results.length && !loading && total > results.length
          ? h('div', { className: 'ghc-sec' },
              h('button', { className: 'ghc-btn blue', onClick: () => onLoadMore(query, page + 1, type) }, '加载更多'),
            )
          : null,
        !loading && !error && query && !results.length
          ? h('div', { className: 'ghc-empty' }, '没有找到匹配结果，换个关键词或类型试试')
          : null,
        !query && !loading ? h('div', { className: 'ghc-empty' }, '输入关键词后回车，或点右侧「搜索」') : null,
      )
    }

    function Overview({ summary, loading, error, query, setQuery, sort, setSort, vis, setVis, onOpenRepo, onOpenOrg, onRefresh, refreshBusy }) {
      const repos = (summary && summary.repos) || []
      const filtered = useMemo(() => {
        const q = query.trim().toLowerCase()
        let list = repos.filter((repo) => {
          if (vis === 'private' && !repo.private) return false
          if (vis === 'public' && repo.private) return false
          if (!q) return true
          return repo.fullName.toLowerCase().includes(q) || (repo.description || '').toLowerCase().includes(q)
        })
        list = list.slice()
        if (sort === 'stars') list.sort((x, y) => y.stars - x.stars)
        else if (sort === 'issues') list.sort((x, y) => y.openIssues - x.openIssues)
        else if (sort === 'name') list.sort((x, y) => x.fullName.localeCompare(y.fullName))
        return list
      }, [repos, query, sort, vis])

      const totalStars = repos.reduce((sum, repo) => sum + (repo.stars || 0), 0)
      const totalIssues = repos.reduce((sum, repo) => sum + (repo.openIssues || 0), 0)

      return div(null,
        summary
          ? div({ className: 'ghc-quota' },
              h('span', { className: 'ghc-dot' }),
              span(null, 'API 剩余 ', h('b', null, fmtNum(summary.quota.remaining)), ' / ', fmtNum(summary.quota.limit)),
              span({ className: 'ghc-muted' }, '·'),
              span(null, '★ 合计 ', h('b', null, fmtNum(totalStars))),
              span(null, '未关 issue ', h('b', null, fmtNum(totalIssues))),
            )
          : null,
        error ? div({ className: 'ghc-error' }, error) : null,
        summary
          ? h('div', { className: 'ghc-sec' },
              h('div', { className: 'ghc-sec-title' },
                span(null, '组织'),
                span({ className: 'ghc-muted' }, summary.orgs.length ? summary.orgs.length + ' 个' : '无'),
              ),
              summary.orgs.length
                ? h('div', { className: 'ghc-orgs' }, summary.orgs.map((org) =>
                    h('button', { key: org.login, className: 'ghc-org', title: org.description || org.login, onClick: () => onOpenOrg(org.login) },
                      h(Avatar, { src: org.avatarUrl, login: org.login, size: 16 }),
                      span(null, org.login),
                      org.publicRepos ? span({ className: 'ghc-muted', style: { fontSize: 10.5 } }, org.publicRepos + ' 仓') : null,
                    ),
                  ))
                : h('div', { className: 'ghc-muted', style: { fontSize: 11.5 } }, '还没有加入组织'),
            )
          : null,
        h('div', { className: 'ghc-sec' },
          h('div', { className: 'ghc-sec-title' },
            span(null, '仓库'),
            span({ className: 'ghc-muted' },
              summary
                ? summary.account.publicRepos + ' 公开' + (summary.account.privateRepos ? ' · ' + summary.account.privateRepos + ' 私有' : '')
                : '',
            ),
          ),
          h('div', { className: 'ghc-toolbar' },
            h('input', { className: 'ghc-search', placeholder: '搜索仓库名 / 描述', value: query, onChange: (e) => setQuery(e.target.value) }),
            h('div', { className: 'ghc-row' },
              h('select', { className: 'ghc-select', value: sort, onChange: (e) => setSort(e.target.value) },
                h('option', { value: 'pushed' }, '最近推送'),
                h('option', { value: 'stars' }, '按 star'),
                h('option', { value: 'issues' }, '按 issue 数'),
                h('option', { value: 'name' }, '按名称'),
              ),
              h('div', { className: 'ghc-chips' },
                h('button', { className: 'ghc-chip' + (vis === 'all' ? ' active' : ''), onClick: () => setVis('all') }, '全部'),
                h('button', { className: 'ghc-chip' + (vis === 'public' ? ' active' : ''), onClick: () => setVis('public') }, '公开'),
                h('button', { className: 'ghc-chip' + (vis === 'private' ? ' active' : ''), onClick: () => setVis('private') }, '私有'),
              ),
            ),
          ),
          loading && !summary ? h('div', { className: 'ghc-loading' }, '加载中…') : null,
          summary
            ? (filtered.length
                ? filtered.map((repo) =>
                    h('button', { key: repo.fullName, className: 'ghc-repo', onClick: () => onOpenRepo(repo.fullName) },
                      h('div', { className: 'ghc-repo-top' },
                        span({ className: 'ghc-repo-name' }, repo.fullName),
                        repo.private ? span({ className: 'ghc-badge private' }, '私有') : span({ className: 'ghc-badge public' }, '公开'),
                        repo.archived ? span({ className: 'ghc-badge' }, '归档') : null,
                      ),
                      repo.description ? h('div', { className: 'ghc-repo-desc' }, repo.description) : null,
                  topicsRow(repo),
                      h('div', { className: 'ghc-meta' },
                        span(null, '★ ', h('b', null, fmtNum(repo.stars))),
                        span(null, 'fork ', h('b', null, fmtNum(repo.forks))),
                        span(null, 'issue ', h('b', null, fmtNum(repo.openIssues))),
                        repo.language ? span(null, repo.language) : null,
                        span(null, relTime(repo.pushedAt || repo.updatedAt)),
                      ),
                    ),
                  )
                : h('div', { className: 'ghc-empty' }, '没有匹配的仓库'))
            : null,
        ),
      )
    }


    const CAPSULE_KEY = 'ghc.capsule.on'
    const capsuleEnabled = () => {
      try {
        return localStorage.getItem(CAPSULE_KEY) === '1'
      } catch (error) {
        return false
      }
    }
    const CODE_KEY = 'ghc.code.on'
    const codeEnabled = () => {
      try {
        return localStorage.getItem(CODE_KEY) !== '0'
      } catch (error) {
        return true
      }
    }
    const setCodeEnabled = (on) => {
      try {
        localStorage.setItem(CODE_KEY, on ? '1' : '0')
      } catch (error) {}
      window.dispatchEvent(new Event('ghc-code-change'))
    }

    const setCapsuleEnabled = (on) => {
      try {
        localStorage.setItem(CAPSULE_KEY, on ? '1' : '0')
      } catch (error) {}
      window.dispatchEvent(new Event('ghc-capsule-change'))
    }

    function Capsule() {
      const [, setLangTick] = useState(0)

      useEffect(() => {
        const sync = () => setLangTick((tick) => tick + 1)
        window.addEventListener('ghc-lang-change', sync)
        window.addEventListener('storage', sync)
        return () => {
          window.removeEventListener('ghc-lang-change', sync)
          window.removeEventListener('storage', sync)
        }
      }, [])

      const [enabled, setEnabled] = useState(capsuleEnabled())
      const [open, setOpen] = useState(false)
      const [summary, setSummary] = useState(null)
      const [refreshedAt, setRefreshedAt] = useState(0)
      const [now, setNow] = useState(Date.now())
      const [notifData, setNotifData] = useState(null)
      const [error, setError] = useState('')
      const [busy, setBusy] = useState(false)

      useEffect(() => subscribeNotif((snap) => setNotifData(snap.data)), [])
      const [pos, setPos] = useState(() => {
        try {
          return JSON.parse(localStorage.getItem('ghc.capsule.pos') || 'null')
        } catch (e) {
          return null
        }
      })
      const [dragging, setDragging] = useState(false)
      const rootRef = useRef(null)
      const dragRef = useRef(null)
      const movedRef = useRef(false)

      useEffect(() => {
        const sync = () => setEnabled(capsuleEnabled())
        window.addEventListener('ghc-capsule-change', sync)
        window.addEventListener('storage', sync)
        return () => {
          window.removeEventListener('ghc-capsule-change', sync)
          window.removeEventListener('storage', sync)
        }
      }, [])

      useEffect(() => {
        if (!pos) return
        try {
          localStorage.setItem('ghc.capsule.pos', JSON.stringify(pos))
        } catch (e) {}
      }, [pos])

      const load = async () => {
        setBusy(true)
        setError('')
        try {
          setSummary(await request('/summary?t=' + Date.now()))
          const stamp = Date.now()
          setRefreshedAt(stamp)
          setNow(stamp)
          scheduleRefresh()
        } catch (err) {
          setError(err.message)
        } finally {
          setBusy(false)
        }
      }

      useEffect(() => {
        if (!enabled || summary) return
        load()
      }, [enabled, summary])

      useEffect(() => {
        if (!enabled || !open) return
        const id = window.setInterval(() => setNow(Date.now()), 1000)
        return () => window.clearInterval(id)
      }, [enabled, open])

      useEffect(() => {
        if (!enabled) return
        return subscribeRefresh(() => {
          load()
          loadNotifications(true)
        })
      }, [enabled])

      useEffect(() => {
        if (!open) return
        const snap = () => {
          const root = rootRef.current
          if (!root) return
          const rect = root.getBoundingClientRect()
          const margin = 8
          let left = rect.left
          let top = rect.top
          if (rect.left < margin) left = margin
          else if (rect.right > window.innerWidth - margin) left = window.innerWidth - rect.width - margin
          if (rect.top < margin) top = margin
          else if (rect.bottom > window.innerHeight - margin) top = window.innerHeight - rect.height - margin
          if (left === rect.left && top === rect.top) return
          setPos({
            left: Math.max(6, Math.min(window.innerWidth - rect.width - 6, left)),
            top: Math.max(6, Math.min(window.innerHeight - rect.height - 6, top)),
          })
        }
        const raf = window.requestAnimationFrame(snap)
        window.addEventListener('resize', snap)
        let observer = null
        if (typeof window.ResizeObserver === 'function' && rootRef.current) {
          observer = new window.ResizeObserver(snap)
          observer.observe(rootRef.current)
        }
        return () => {
          window.cancelAnimationFrame(raf)
          window.removeEventListener('resize', snap)
          if (observer) observer.disconnect()
        }
      }, [open])

      const startDrag = (e) => {
        if (e.button !== 0) return
        const root = rootRef.current
        if (!root) return
        const rect = root.getBoundingClientRect()
        dragRef.current = { startX: e.clientX, startY: e.clientY, left: rect.left, top: rect.top, w: rect.width, h: rect.height }
        movedRef.current = false
        setDragging(true)
        const move = (ev) => {
          const d = dragRef.current
          if (!d) return
          const dx = ev.clientX - d.startX
          const dy = ev.clientY - d.startY
          if (Math.abs(dx) + Math.abs(dy) > 3) movedRef.current = true
          setPos({
            left: Math.max(6, Math.min(window.innerWidth - d.w - 6, d.left + dx)),
            top: Math.max(6, Math.min(window.innerHeight - d.h - 6, d.top + dy)),
          })
        }
        const up = () => {
          dragRef.current = null
          setDragging(false)
          window.removeEventListener('pointermove', move)
          window.removeEventListener('pointerup', up)
        }
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', up)
        e.preventDefault()
      }

      const guard = (fn) => (e) => {
        if (movedRef.current) {
          movedRef.current = false
          return
        }
        fn(e)
      }

      if (!enabled) return null

      const style = pos
        ? { left: pos.left + 'px', top: pos.top + 'px', right: 'auto', bottom: 'auto' }
        : undefined

      const account = summary && summary.account
      const repos = summary ? summary.repos.slice(0, 4) : []
      const stars = summary ? summary.repos.reduce((sum, repo) => sum + (repo.stars || 0), 0) : 0
      const issues = summary ? summary.repos.reduce((sum, repo) => sum + (repo.openIssues || 0), 0) : 0
      const dragCursor = dragging ? 'grabbing' : 'grab'
      const remain = REFRESH.nextAt ? Math.max(0, Math.ceil((REFRESH.nextAt - now) / 1000)) : 0
      const remainLabel = remain ? Math.floor(remain / 60) + ':' + String(remain % 60).padStart(2, '0') : ''
      const refreshTime = refreshedAt
        ? new Date(refreshedAt).toLocaleTimeString(LANG === 'en' ? 'en-GB' : 'zh-CN', { hour: '2-digit', minute: '2-digit' })
        : '—'
      const metaLeft = LANG === 'en'
        ? 'Updated ' + refreshTime + (remainLabel ? ' · next in ' + remainLabel : '')
        : '上次刷新 ' + refreshTime + (remainLabel ? ' · 下次刷新 ' + remainLabel : '')

      if (!open) {
        return h('div', { className: 'ghc-cap', ref: rootRef, style },
          h('button', {
            className: 'ghc-cap-pill',
            title: 'GitHub 控制台（可拖动）',
            onPointerDown: startDrag,
            onClick: guard(() => setOpen(true)),
            style: { cursor: dragCursor },
          },
            h(GuideIcon, { width: 14, height: 14 }),
            span(null, 'GitHub'),
            summary ? span({ className: 'ghc-muted' }, '★' + stars + ' · ' + summary.repos.length + ' 仓') : null,
            notifData && notifData.unreadCount ? span({ className: 'ghc-cap-unread' }, notifData.unreadCount + ' 未读') : null,
            h('span', { className: 'ghc-cap-dot' }),
          ),
        )
      }

      return h('div', { className: 'ghc-cap', ref: rootRef, style },
        h('div', { className: 'ghc-cap-card' },
          h('div', { className: 'ghc-cap-head', onPointerDown: startDrag, style: { cursor: dragCursor } },
            account ? h('img', { src: account.avatarUrl, alt: account.login, style: { width: 22, height: 22, borderRadius: '50%' } }) : null,
            span({ className: 'ghc-cap-name' }, account ? '@' + account.login : 'GitHub'),
            notifData && notifData.unreadCount
              ? h('button', {
                  className: 'ghc-cap-unread',
                  title: '通知',
                  onPointerDown: (e) => e.stopPropagation(),
                  onClick: () => {
                    try { window.dispatchEvent(new Event('ghc-open-notifications')) } catch (error) {}
                    try { window.__GHC_OPEN_CONSOLE__ && window.__GHC_OPEN_CONSOLE__() } catch (error) {}
                  },
                }, notifData.unreadCount + ' 未读')
              : null,
            h('button', { className: 'ghc-cap-x', title: '最小化', 'aria-label': '最小化', onPointerDown: (e) => e.stopPropagation(), onClick: guard(() => setOpen(false)) }, h(Icon, { name: 'minus', size: 14 })),
          ),
          h('div', { className: 'ghc-cap-stats' },
            h('div', { className: 'ghc-cap-stat' }, h('b', null, summary ? summary.repos.length : '—'), h('span', null, LANG === 'en' ? 'Repos' : '仓库')),
            h('div', { className: 'ghc-cap-stat' }, h('b', null, summary ? stars : '—'), h('span', null, LANG === 'en' ? 'Stars' : 'star')),
            h('div', { className: 'ghc-cap-stat' }, h('b', null, summary ? issues : '—'), h('span', null, LANG === 'en' ? 'Issues' : 'issue')),
          ),
          h('div', { className: 'ghc-cap-meta' },
            span(null, metaLeft),
          ),
          h('div', { className: 'ghc-cap-sec' }, '最近推送'),
          repos.length
            ? repos.map((repo) =>
                h('button', { key: repo.fullName, className: 'ghc-cap-repo', onClick: () => openExternal(repo.htmlUrl), title: repo.fullName },
                  span({ className: 'ghc-cap-repo-name' }, repo.fullName),
                  span({ className: 'ghc-cap-repo-meta' }, '★' + repo.stars),
                ),
              )
            : h('div', { className: 'ghc-muted', style: { fontSize: 11 } }, summary ? '没有仓库' : '加载中…'),
          error ? h('div', { className: 'ghc-cap-err' }, error) : null,
          h('div', { className: 'ghc-cap-actions' },
            h('button', {
              className: 'ghc-btn',
              onClick: refreshNow,
              disabled: busy,
              title: remainLabel ? '距离下次自动刷新 ' + remainLabel : '手动刷新',
            }, busy ? '刷新中…' : '刷新'),
            h('button', { className: 'ghc-btn primary', onClick: () => { try { window.__GHC_OPEN_CONSOLE__ && window.__GHC_OPEN_CONSOLE__() } catch (err) {} } }, '打开控制台'),
            h('button', { className: 'ghc-btn', title: '隐藏胶囊', onClick: () => setCapsuleEnabled(false) }, '隐藏'),
          ),
        ),
      )
    }

    function OrgView({ org, repos, onBack, onOpenRepo, onRefresh }) {
      if (!org) {
        return div(null,
          h('button', { className: 'ghc-back', onClick: onBack }, h(Icon, { name: 'back' }), ' 返回仓库列表'),
          h('div', { className: 'ghc-empty' }, '找不到组织信息，刷新试试'),
        )
      }
      return div(null,
        h('button', { className: 'ghc-back', onClick: onBack }, h(Icon, { name: 'back' }), ' 返回仓库列表'),
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, margin: '4px 0 2px' } },
          h(Avatar, { src: org.avatarUrl, login: org.login, size: 28 }),
          h('div', { style: { minWidth: 0 } },
            h('div', { className: 'ghc-h2', style: { margin: 0 } }, org.name || org.login),
            h('div', { className: 'ghc-sub' }, '@' + org.login),
          ),
        ),
        org.description ? h('div', { className: 'ghc-desc' }, org.description) : null,
        h('div', { className: 'ghc-pills' },
          h('span', { className: 'ghc-pill' }, '仓库 ', h('b', null, fmtNum(repos.length))),
          org.location ? h('span', { className: 'ghc-pill' }, org.location) : null,
        ),
        h('div', { className: 'ghc-actions' },
          h('button', { className: 'ghc-btn', onClick: () => openExternal(org.url) }, h(Icon, { name: 'ext' }), ' 打开组织主页'),
          h('button', { className: 'ghc-btn', onClick: onRefresh }, h(Icon, { name: 'refresh' }), ' 刷新'),
        ),
        h('div', { className: 'ghc-sec' },
          h('div', { className: 'ghc-sec-title' }, span(null, '仓库'), span({ className: 'ghc-muted' }, repos.length + ' 个')),
          repos.length
            ? repos.map((repo) =>
                h('button', { key: repo.fullName, className: 'ghc-repo', onClick: () => onOpenRepo(repo.fullName) },
                  h('div', { className: 'ghc-repo-top' },
                    span({ className: 'ghc-repo-name' }, repo.name),
                    repo.private ? span({ className: 'ghc-badge private' }, '私有') : span({ className: 'ghc-badge public' }, '公开'),
                    repo.archived ? span({ className: 'ghc-badge' }, '归档') : null,
                  ),
                  repo.description ? h('div', { className: 'ghc-repo-desc' }, repo.description) : null,
                  topicsRow(repo),
                  h('div', { className: 'ghc-meta' },
                    span(null, '★ ', h('b', null, fmtNum(repo.stars))),
                    span(null, 'issue ', h('b', null, fmtNum(repo.openIssues))),
                    repo.language ? span(null, repo.language) : null,
                    span(null, relTime(repo.pushedAt || repo.updatedAt)),
                  ),
                ),
              )
            : h('div', { className: 'ghc-empty' }, '这个组织下没有可见的仓库'),
        ),
      )
    }

    function RepoView({ data, loading, error, onBack, onRefresh, onAct, onNewIssue, onStar }) {
      const [tab, setTab] = useState('files')
      const [busy, setBusy] = useState('')
      const [showCode, setShowCode] = useState(codeEnabled())
      const loadedRef = useRef('')
      const [parts, setParts] = useState({})
      const [partLoading, setPartLoading] = useState('')
      const [partError, setPartError] = useState('')

      useEffect(() => {
        const sync = () => setShowCode(codeEnabled())
        window.addEventListener('ghc-code-change', sync)
        window.addEventListener('storage', sync)
        return () => {
          window.removeEventListener('ghc-code-change', sync)
          window.removeEventListener('storage', sync)
        }
      }, [])
      const [branches, setBranches] = useState([])
      const [branch, setBranch] = useState('')
      const [tree, setTree] = useState(null)
      const [file, setFile] = useState(null)
      const [selectedPath, setSelectedPath] = useState('')
      const [fileLoading, setFileLoading] = useState(false)
      const [fileError, setFileError] = useState('')
      const [treeLoading, setTreeLoading] = useState(false)
      const [treeError, setTreeError] = useState('')
      const repoName = data && data.repo ? data.repo.fullName : ''

      useEffect(() => {
        if (!repoName) return
        const apply = (list) => {
          setBranches(list)
          const def = list.find((b) => b.name === data.repo.defaultBranch) || list[0]
          setBranch(def ? def.name : data.repo.defaultBranch || '')
        }
        const cached = CLIENT_BRANCH_CACHE.get(repoName)
        if (cached && Date.now() - cached.at < CLIENT_CACHE_TTL) {
          apply(cached.data)
          return
        }
        let alive = true
        ;(async () => {
          try {
            const payload = await request('/branches?repo=' + encodeURIComponent(repoName))
            if (!alive) return
            const list = payload.branches || []
            CLIENT_BRANCH_CACHE.set(repoName, { at: Date.now(), data: list })
            apply(list)
          } catch (error) {
            if (alive) setTreeError(error.message)
          }
        })()
        return () => { alive = false }
      }, [repoName])

      const loadPath = async (targetPath, ref, force) => {
        if (!repoName) return
        const useRef = ref || branch
        const key = repoName + '|' + useRef + '|' + (targetPath || '')
        const immutable = /^[0-9a-f]{40}$/i.test(useRef)
        if (!force) {
          const cached = CLIENT_TREE_CACHE.get(key)
          if (cached && (immutable || Date.now() - cached.at < CLIENT_CACHE_TTL)) {
            setTree(cached.data)
            setTreeError('')
            return
          }
        }
        setTreeLoading(true)
        setTreeError('')
        try {
          const payload = await request(
            '/tree?repo=' + encodeURIComponent(repoName) + '&ref=' + encodeURIComponent(useRef) + '&path=' + encodeURIComponent(targetPath || '') + (force ? '&force=1' : ''),
          )
          CLIENT_TREE_CACHE.set(key, { at: Date.now(), data: payload })
          loadedRef.current = useRef
          if (payload.type === 'file') {
            setFile(payload)
            setSelectedPath(payload.path)
          } else {
            setTree(payload)
            setFile(null)
            setSelectedPath('')
          }
        } catch (error) {
          setTreeError(error.message)
        } finally {
          setTreeLoading(false)
        }
      }

      const loadFile = async (targetPath, ref, force) => {
        if (!repoName) return
        const useRef = ref || branch
        const key = repoName + '|' + useRef + '|' + (targetPath || '')
        const immutable = /^[0-9a-f]{40}$/i.test(useRef)
        setSelectedPath(targetPath)
        if (!force) {
          const cached = CLIENT_TREE_CACHE.get(key)
          if (cached && cached.data && cached.data.type === 'file' && (immutable || Date.now() - cached.at < CLIENT_CACHE_TTL)) {
            setFile(cached.data)
            setFileError('')
            return
          }
        }
        setFileLoading(true)
        setFileError('')
        try {
          const payload = await request(
            '/tree?repo=' + encodeURIComponent(repoName) + '&ref=' + encodeURIComponent(useRef) + '&path=' + encodeURIComponent(targetPath || '') + (force ? '&force=1' : ''),
          )
          CLIENT_TREE_CACHE.set(key, { at: Date.now(), data: payload })
          setFile(payload)
        } catch (error) {
          setFileError(error.message)
          setFile(null)
        } finally {
          setFileLoading(false)
        }
      }

      const refreshTree = async () => {
        if (!repoName) return
        try {
          const payload = await request('/branches?repo=' + encodeURIComponent(repoName) + '&force=1')
          const list = payload.branches || []
          CLIENT_BRANCH_CACHE.set(repoName, { at: Date.now(), data: list })
          setBranches(list)
          const sha = (list.find((b) => b.name === branch) || {}).sha || branch
          await loadPath(tree && tree.path ? tree.path : '', sha, true)
          if (selectedPath) await loadFile(selectedPath, sha, true)
        } catch (error) {
          setTreeError(error.message)
        }
      }

      const branchSha = (branches.find((b) => b.name === branch) || {}).sha || ''

      useEffect(() => {
        setParts({})
        setPartLoading('')
        setPartError('')
      }, [repoName])

      const loadPart = async (part, force) => {
        if (!repoName || part === 'files') return
        if (!force && parts[part]) return
        setPartLoading(part)
        setPartError('')
        try {
          const payload = await request('/repo?repo=' + encodeURIComponent(repoName) + '&part=' + part + '&t=' + Date.now())
          const key = part === 'actions' ? 'runs' : part
          setParts((prev) => ({ ...prev, [part]: payload[key] || [] }))
        } catch (error) {
          setPartError(error.message)
        } finally {
          setPartLoading('')
        }
      }

      const actAndReload = async (kind, payload) => {
        await onAct(kind, payload)
        if (tab !== 'files') loadPart(tab, true)
      }

      useEffect(() => {
        if (tab !== 'files') loadPart(tab)
      }, [tab, repoName])

      useEffect(() => {
        if (!repoName) return
        const guess = (data.repo && data.repo.defaultBranch) || 'main'
        loadedRef.current = ''
        loadPath('', guess)
      }, [repoName])

      useEffect(() => {
        if (!repoName || !branch) return
        const ref = branchSha || branch
        if (loadedRef.current === ref) return
        if (loadedRef.current === branch) {
          if (branchSha) loadedRef.current = branchSha
          return
        }
        loadPath('', ref)
      }, [repoName, branch, branchSha])

      const run = (name, fn) => async () => {
        setBusy(name)
        try {
          await fn()
        } finally {
          setBusy('')
        }
      }

      if (!data) {
        return div(null,
          h('button', { className: 'ghc-back', onClick: onBack }, h(Icon, { name: 'back' }), ' 返回'),
          loading ? h('div', { className: 'ghc-loading' }, '加载仓库…') : null,
          error ? div({ className: 'ghc-error' }, error) : null,
        )
      }

      const repo = data.repo
      return div(null,
        h('button', { className: 'ghc-back', onClick: onBack }, h(Icon, { name: 'back' }), ' 返回仓库列表'),
        h('div', { className: 'ghc-h2' }, repo.fullName),
        repo.description ? h('div', { className: 'ghc-desc' }, repo.description) : null,
        h('div', { className: 'ghc-pills' },
          h('span', { className: 'ghc-pill' }, '★ ', h('b', null, fmtNum(repo.stars))),
          h('span', { className: 'ghc-pill' }, 'fork ', h('b', null, fmtNum(repo.forks))),
          h('span', { className: 'ghc-pill' }, 'issue ', h('b', null, fmtNum(repo.openIssues))),
          repo.language ? h('span', { className: 'ghc-pill' }, repo.language) : null,
          h('span', { className: 'ghc-pill' }, repo.private ? '私有' : '公开'),
        ),
        topicsRow(repo, 8, 'detail'),
        h('div', { className: 'ghc-actions' },
          h('button', { className: 'ghc-btn blue', onClick: () => openExternal(repo.htmlUrl) }, h(Icon, { name: 'ext' }), ' 打开网页'),
          h('button', { className: 'ghc-btn green', onClick: onNewIssue }, h(Icon, { name: 'issue' }), ' 新建 Issue'),
          h('button', { className: 'ghc-btn amber', onClick: run('star', onStar) }, busy === 'star' ? '处理中…' : h(Icon, { name: 'star' }), ' Star'),
          h('button', { className: 'ghc-btn', onClick: async () => { await onRefresh(); if (tab !== 'files') loadPart(tab, true) }, disabled: !!busy }, h(Icon, { name: 'refresh' }), ' 刷新'),
        ),
        h('div', { className: 'ghc-tabs' },
          ['files', 'issues', 'pulls', 'actions', 'commits'].map((key) =>
            h('button', { key, className: 'ghc-tab' + (tab === key ? ' active' : ''), onClick: () => setTab(key) },
              { files: '文件', issues: 'Issues', pulls: 'PR', actions: 'Actions', commits: '提交' }[key],
            ),
          ),
        ),
        tab === 'files'
          ? div(null,
              h('div', { className: 'ghc-row', style: { marginBottom: 8 } },
                h(Icon, { name: 'branch' }),
                h('select', {
                  className: 'ghc-select',
                  value: branch,
                  onChange: (e) => { setTree(null); setFile(null); setSelectedPath(''); setBranch(e.target.value) },
                },
                  branches.length
                    ? branches.map((b) => h('option', { key: b.name, value: b.name }, b.name))
                    : h('option', { value: branch }, branch || repo.defaultBranch || 'main'),
                ),
                span({ className: 'ghc-muted', style: { fontSize: 10.5 } }, branches.length ? branches.length + ' 个分支' : ''),
                branchSha ? span({ className: 'ghc-muted', style: { fontSize: 10.5, fontFamily: 'ui-monospace, monospace' } }, branchSha.slice(0, 7)) : null,
                h('button', {
                  className: 'ghc-iconbtn',
                  title: '刷新分支并重新拉取当前目录（Git 节点变了才会重新下载）',
                  onClick: refreshTree,
                }, h(Icon, { name: 'refresh' })),
              ),
              h('div', { className: 'ghc-split' + (showCode ? '' : ' single') },
                h('div', { className: 'ghc-split-left' },
                  h('div', { className: 'ghc-crumbs' },
                    h('button', { className: 'ghc-link', onClick: () => loadPath('', branchSha || branch) }, repo.name),
                    (tree && tree.path ? tree.path.split('/') : []).map((part, index, all) =>
                      h('span', { key: part + index },
                        span({ className: 'ghc-muted' }, ' / '),
                        h('button', { className: 'ghc-link', onClick: () => loadPath(all.slice(0, index + 1).join('/'), branchSha || branch) }, part),
                      ),
                    ),
                  ),
                  treeError ? div({ className: 'ghc-error' }, treeError) : null,
                  treeLoading && !tree ? h('div', { className: 'ghc-loading' }, '加载目录…') : null,
                  tree && tree.type === 'dir'
                    ? (tree.entries.length
                        ? tree.entries.map((entry) =>
                            h('button', {
                              key: entry.path,
                              className: 'ghc-file' + (selectedPath === entry.path ? ' active' : ''),
                              onClick: () => {
                                if (entry.type === 'dir') return loadPath(entry.path, branchSha || branch)
                                const ref = branchSha || branch
                                if (!showCode) {
                                  const url = 'https://github.com/' + repoName + '/blob/' + ref + '/' + entry.path.split('/').map(encodeURIComponent).join('/')
                                  return openExternal(url)
                                }
                                loadFile(entry.path, ref)
                              },
                            },
                              h(Icon, { name: entry.type === 'dir' ? 'folder' : 'file' }),
                              span({ className: 'ghc-file-name' }, entry.name),
                            ),
                          )
                        : h('div', { className: 'ghc-empty' }, '空目录'))
                    : null,
                ),
                h('div', { className: 'ghc-split-right' },
                  fileLoading ? h('div', { className: 'ghc-loading' }, '加载文件…') : null,
                  !fileLoading && fileError ? div({ className: 'ghc-error' }, fileError) : null,
                  !fileLoading && !fileError && file
                    ? div(null,
                        h('div', { className: 'ghc-file-head' },
                          h(Icon, { name: 'file' }),
                          span({ className: 'ghc-file-name', style: { fontWeight: 600 } }, file.name),
                          span({ className: 'ghc-muted', style: { fontSize: 10.5 } }, fmtSize(file.size)),
                          h('button', { className: 'ghc-btn blue small', onClick: () => openExternal(file.htmlUrl) }, '打开网页'),
                          h('button', { className: 'ghc-iconbtn', title: '关闭预览', onClick: () => { setFile(null); setSelectedPath('') } }, h(Icon, { name: 'minus', size: 13 })),
                        ),
                        file.binary
                          ? h('div', { className: 'ghc-empty' }, '二进制文件，无法在面板里预览')
                          : file.tooLarge
                            ? h('div', { className: 'ghc-empty' }, '文件较大（超过 1MB），请在浏览器中查看')
                            : h('pre', { className: 'ghc-code' }, file.truncated ? file.content + '\n\n…（已截断，完整内容请打开网页）' : file.content),
                      )
                    : null,
                  !fileLoading && !fileError && !file
                    ? h('div', { className: 'ghc-empty' }, '点击左侧文件查看内容')
                    : null,
                ),
              ),
            )
          : null,
        partError ? div({ className: 'ghc-error' }, partError) : null,
        tab === 'issues'
          ? (partLoading === 'issues' && !parts.issues
              ? h('div', { className: 'ghc-loading' }, '加载 Issues…')
              : parts.issues && parts.issues.length
              ? parts.issues.map((it) =>
                  h('div', { key: it.number, className: 'ghc-item' },
                    h('div', { className: 'ghc-item-top' },
                      span({ className: 'ghc-num' }, '#' + it.number),
                      span({ className: 'ghc-item-title', onClick: () => openExternal(it.htmlUrl), title: it.title }, it.title),
                    ),
                    h('div', { className: 'ghc-item-meta' },
                      span(null, it.user), span(null, relTime(it.updatedAt)),
                      it.comments ? span(null, '评论 ' + it.comments) : null,
                      it.labels.map((label) => h('span', { key: label, className: 'ghc-label' }, label)),
                      h('button', {
                        className: 'ghc-btn danger small', style: { marginLeft: 'auto' },
                        onClick: () => actAndReload('close-issue', { number: it.number }),
                      }, '关闭'),
                    ),
                  ),
                )
              : h('div', { className: 'ghc-empty' }, '没有打开的 Issue'))
          : null,
        tab === 'pulls'
          ? (partLoading === 'pulls' && !parts.pulls
              ? h('div', { className: 'ghc-loading' }, '加载 PR…')
              : parts.pulls && parts.pulls.length
              ? parts.pulls.map((pr) =>
                  h('div', { key: pr.number, className: 'ghc-item' },
                    h('div', { className: 'ghc-item-top' },
                      span({ className: 'ghc-num' }, '#' + pr.number),
                      span({ className: 'ghc-item-title', onClick: () => openExternal(pr.htmlUrl), title: pr.title }, pr.title),
                    ),
                    h('div', { className: 'ghc-item-meta' },
                      span(null, pr.head + ' → ' + pr.base),
                      span(null, relTime(pr.updatedAt)),
                      pr.draft ? span({ className: 'ghc-label' }, 'draft') : null,
                      h('button', {
                        className: 'ghc-btn purple small', style: { marginLeft: 'auto' },
                        onClick: () => {
                          if (window.confirm(LANG === 'en' ? 'Merge #' + pr.number + '?' : '合并 #' + pr.number + '？')) actAndReload('merge-pr', { number: pr.number, method: 'squash' })
                        },
                      }, '合并'),
                    ),
                  ),
                )
              : h('div', { className: 'ghc-empty' }, '没有打开的 PR'))
          : null,
        tab === 'actions'
          ? (partLoading === 'actions' && !parts.actions
              ? h('div', { className: 'ghc-loading' }, '加载 Actions…')
              : parts.actions && parts.actions.length
              ? parts.actions.map((runItem) =>
                  h('div', { key: runItem.id, className: 'ghc-item' },
                    h('div', { className: 'ghc-item-top' },
                      span({ className: runItem.conclusion === 'success' ? 'ghc-run-ok' : runItem.conclusion === 'failure' ? 'ghc-run-bad' : 'ghc-run-run' }, '●'),
                      span({ className: 'ghc-item-title', onClick: () => openExternal(runItem.htmlUrl) }, runItem.name + ' · ' + runItem.branch),
                    ),
                    h('div', { className: 'ghc-item-meta' },
                      span(null, runItem.status + (runItem.conclusion ? ' / ' + runItem.conclusion : '')),
                      span(null, runItem.event), span(null, relTime(runItem.createdAt)),
                      h('button', {
                        className: 'ghc-btn amber small', style: { marginLeft: 'auto' },
                        onClick: () => actAndReload('rerun', { runId: runItem.id }),
                      }, '重跑'),
                    ),
                  ),
                )
              : h('div', { className: 'ghc-empty' }, '没有 Actions 运行记录'))
          : null,
        tab === 'commits'
          ? (partLoading === 'commits' && !parts.commits
              ? h('div', { className: 'ghc-loading' }, '加载提交…')
              : parts.commits && parts.commits.length
              ? parts.commits.map((commit) =>
                  h('div', { key: commit.sha, className: 'ghc-item' },
                    h('div', { className: 'ghc-item-top' },
                      span({ className: 'ghc-num' }, commit.sha),
                      span({ className: 'ghc-item-title', onClick: () => openExternal(commit.htmlUrl), title: commit.message }, commit.message),
                    ),
                    h('div', { className: 'ghc-item-meta' }, span(null, commit.author), span(null, relTime(commit.date))),
                  ),
                )
              : h('div', { className: 'ghc-empty' }, '没有提交记录'))
          : null,
      )
    }

    function NotificationsView({ data, loading, error, onBack, onOpen, onRead, onReadAll, onRefresh }) {
      const items = (data && data.items) || []
      const unread = (data && data.unreadCount) || 0
      return div(null,
        h('button', { className: 'ghc-back', onClick: onBack }, h(Icon, { name: 'back' }), ' 返回仓库列表'),
        h('div', { className: 'ghc-head-row' },
          h('div', { className: 'ghc-h2' }, '通知'),
          span({ className: 'ghc-muted', style: { fontSize: 11 } }, unread ? unread + ' 条未读' : '没有未读'),
          h('div', { className: 'ghc-head-actions' },
            h('button', { className: 'ghc-btn blue small', onClick: onRefresh, disabled: loading }, loading ? '刷新中…' : '刷新'),
            h('button', { className: 'ghc-btn small', onClick: onReadAll, disabled: !unread }, '全部已读'),
          ),
        ),
        error ? div({ className: 'ghc-error' }, error) : null,
        loading && !data ? h('div', { className: 'ghc-loading' }, '加载中…') : null,
        items.length
          ? items.map((item) =>
              h('div', { className: 'ghc-notif' + (item.unread ? ' unread' : ''), key: item.id },
                h('span', { className: 'ghc-notif-dot' + (item.unread ? '' : ' read') }),
                h('div', { className: 'ghc-notif-main' },
                  h('div', { className: 'ghc-notif-title', onClick: () => onOpen(item.url) }, item.title),
                  h('div', { className: 'ghc-notif-meta' },
                    span(null, item.repo),
                    item.type ? span(null, ' · ' + item.type) : null,
                    item.reason ? span(null, ' · ' + item.reason) : null,
                    item.updatedAt ? span(null, ' · ' + relTime(item.updatedAt)) : null,
                  ),
                ),
                item.unread ? h('button', { className: 'ghc-btn small', onClick: () => onRead(item.id) }, '已读') : null,
              ),
            )
          : (loading ? null : h('div', { className: 'ghc-empty' }, '没有通知')),
      )
    }

    function Settings({ status, onSaveToken, onRefresh, onBack }) {
      const [token, setToken] = useState('')
      const [busy, setBusy] = useState(false)
      const [message, setMessage] = useState('')
      const [showCodeOption, setShowCodeOption] = useState(codeEnabled())
      const [refreshMins, setRefreshMins] = useState(refreshMinutes())
      const [cache, setCache] = useState(null)
      const [cacheError, setCacheError] = useState('')
      const [cacheBusy, setCacheBusy] = useState(false)
      const [cacheMsg, setCacheMsg] = useState('')

      useEffect(() => {
        const sync = () => setShowCodeOption(codeEnabled())
        window.addEventListener('ghc-code-change', sync)
        window.addEventListener('storage', sync)
        return () => {
          window.removeEventListener('ghc-code-change', sync)
          window.removeEventListener('storage', sync)
        }
      }, [])

      useEffect(() => {
        let alive = true
        request('/cache')
          .then((data) => {
            if (alive) setCache({ enabled: data.enabled, maxMB: data.maxMB, usedBytes: data.usedBytes || 0, files: data.files || 0 })
          })
          .catch(() => { if (alive) setCacheError('缓存服务需要重启一次 DSH 后生效') })
        return () => { alive = false }
      }, [])

      const saveCache = async (payload) => {
        setCacheBusy(true)
        setCacheMsg('')
        try {
          const data = await request('/cache', { method: 'POST', body: JSON.stringify(payload) })
          setCache({ enabled: data.enabled, maxMB: data.maxMB, usedBytes: data.usedBytes || 0, files: data.files || 0 })
          setCacheMsg('已保存')
        } catch (error) {
          setCacheMsg(error.message)
        } finally {
          setCacheBusy(false)
        }
      }

      const save = async () => {
        if (!token.trim()) return
        setBusy(true)
        setMessage('')
        try {
          await onSaveToken(token.trim())
          setToken('')
          setMessage('已保存，并验证通过')
        } catch (error) {
          setMessage(error.message)
        } finally {
          setBusy(false)
        }
      }

      const connected = !!(status && status.connected)
      const source = status && status.source
      const accountRaw = status && status.account
      const accountLogin = typeof accountRaw === 'string' ? accountRaw : (accountRaw && accountRaw.login) || ''

      return div({ className: 'ghc-settings' },
        h('button', { className: 'ghc-back', onClick: onBack },
          h(Icon, { name: 'back' }), ' 返回仓库列表'),

        h('div', { className: 'ghc-card' },
          h('div', { className: 'ghc-card-title' }, '连接'),
          h('div', { className: 'ghc-field' },
            span({ className: 'ghc-field-label' }, '状态'),
            div({ className: 'ghc-field-body' },
              h('span', { className: 'ghc-dot' + (connected ? '' : ' off') }),
              span(null, connected ? '已连接 @' + accountLogin : '未连接'),
              source ? span({ className: 'ghc-muted' }, '· ') : null,
              source ? span({ className: 'ghc-muted' }, '来源：' + source) : null,
            ),
          ),
          h('div', { className: 'ghc-field' },
            span({ className: 'ghc-field-label' }, 'Token'),
            div({ className: 'ghc-field-body' },
              h('input', {
                className: 'ghc-input',
                value: token,
                placeholder: 'ghp_… 或 github_pat_…',
                onChange: (e) => setToken(e.target.value),
                onKeyDown: (e) => { if (e.key === 'Enter') save() },
              }),
              h('button', { className: 'ghc-btn purple small', onClick: save, disabled: busy || !token.trim() }, busy ? '保存中…' : '保存'),
            ),
          ),
          message ? div({ className: message === '已保存，并验证通过' ? 'ghc-muted' : 'ghc-error', style: { fontSize: 11.5 } }, message) : null,
          h('div', { className: 'ghc-hint' }, 'Token 存在 DSH 的 credential store（记录 dsh-github/token），不会交给浏览器。'),
          h('details', { className: 'ghc-details' },
            h('summary', null, '如何获取 token'),
            h('div', { className: 'ghc-details-body' },
              '1. 打开 GitHub 的 Fine-grained tokens（推荐）或 Classic tokens；',
              h('br'),
              '2. Generate new token，Name 随便填，Expiration 选 90 天；',
              h('br'),
              '3. 细粒度选 All repositories，权限 Contents/Issues/Pull requests/Actions 读写 + Metadata 读；',
              h('br'),
              '4. 经典 token 勾 repo + workflow；',
              h('br'),
              '5. 复制 github_pat_ / ghp_ 开头的字符串粘贴到上面。',
              h('br'),
              '注意：token 只显示一次；组织仓库可能需要管理员批准；缺权限会 403。',
            ),
          ),
          h('div', { style: { marginTop: 8 } },
            h('button', { className: 'ghc-btn blue small', onClick: () => openExternal('https://github.com/settings/tokens') }, '打开 GitHub 令牌设置页'),
          ),
        ),

        h('div', { className: 'ghc-card' },
          h('div', { className: 'ghc-card-title' }, '显示'),
          h('div', { className: 'ghc-field' },
            span({ className: 'ghc-field-label' }, '语言'),
            div({ className: 'ghc-field-body' },
              h('select', {
                className: 'ghc-select',
                value: LANG,
                onChange: (e) => setLanguage(e.target.value),
              },
                h('option', { value: 'zh' }, '中文'),
                h('option', { value: 'en' }, 'English'),
              ),
            ),
          ),
          h('div', { className: 'ghc-field' },
            span({ className: 'ghc-field-label' }, '代码预览'),
            div({ className: 'ghc-field-body' },
              h('label', { className: 'ghc-check' },
                h('input', {
                  type: 'checkbox',
                  checked: showCodeOption,
                  onChange: (e) => { setShowCodeOption(e.target.checked); setCodeEnabled(e.target.checked) },
                }),
                span(null, '在文件页显示代码预览'),
              ),
            ),
          ),
          h('div', { className: 'ghc-hint' }, '关闭后文件页只显示列表，点文件直接在浏览器打开。'),
        ),

        h('div', { className: 'ghc-card' },
          h('div', { className: 'ghc-card-title' }, '刷新'),
          h('div', { className: 'ghc-field' },
            span({ className: 'ghc-field-label' }, '间隔'),
            div({ className: 'ghc-field-body' },
              h('select', {
                className: 'ghc-select',
                value: String(refreshMins),
                onChange: (e) => {
                  const value = Number(e.target.value)
                  setRefreshMins(value)
                  try { localStorage.setItem('ghc.refresh.mins', String(value)) } catch (error) {}
                  scheduleRefresh()
                },
              },
                [
                  [0, '不检查'],
                  [15, '15 分钟'],
                  [30, '30 分钟'],
                  [60, '1 小时'],
                  [120, '2 小时'],
                ].map((pair) => h('option', { key: pair[0], value: String(pair[0]) }, pair[1])),
              ),
              h('button', { className: 'ghc-btn blue small', onClick: refreshNow }, '立即刷新'),
            ),
          ),
          h('div', { className: 'ghc-hint' }, '控制台、悬浮窗和通知共用这个计时器，默认 1 小时；修改后会重置倒计时。'),
        ),

        h('div', { className: 'ghc-card' },
          h('div', { className: 'ghc-card-title' }, '文件缓存'),
          h('div', { className: 'ghc-field' },
            span({ className: 'ghc-field-label' }, '状态'),
            div({ className: 'ghc-field-body' },
              h('span', { className: 'ghc-dot' + (cache && cache.enabled ? '' : ' off') }),
              span(null, cache ? (cache.enabled ? '磁盘缓存已启用' : '磁盘缓存已关闭') : (cacheError || '读取中…')),
              cache ? span({ className: 'ghc-muted' }, '已用 ' + fmtSize(cache.usedBytes) + ' / ' + cache.maxMB + ' MB · ' + cache.files + ' 个文件') : null,
            ),
          ),
          h('div', { className: 'ghc-field' },
            span({ className: 'ghc-field-label' }, '上限'),
            div({ className: 'ghc-field-body' },
              h('input', {
                className: 'ghc-input',
                style: { width: 80 },
                type: 'number',
                min: 20,
                max: 4096,
                value: cache ? cache.maxMB : '',
                disabled: !cache || cacheBusy,
                onChange: (e) => setCache((prev) => (prev ? { ...prev, maxMB: Number(e.target.value) } : prev)),
              }),
              span({ className: 'ghc-muted' }, 'MB'),
              h('button', { className: 'ghc-btn blue small', disabled: !cache || cacheBusy, onClick: () => saveCache({ enabled: cache.enabled, maxMB: cache.maxMB }) }, '保存'),
              h('button', { className: 'ghc-btn danger small', disabled: cacheBusy, onClick: () => saveCache({ clear: true, enabled: cache ? cache.enabled : true, maxMB: cache ? cache.maxMB : 200 }) }, '清理缓存'),
            ),
          ),
          cacheMsg ? div({ className: cacheMsg === '已保存' ? 'ghc-muted' : 'ghc-error', style: { fontSize: 11.5 } }, cacheMsg) : null,
          h('div', { className: 'ghc-hint' }, '按 commit SHA 缓存；超过上限自动删除最久未访问的文件；关闭磁盘缓存会清理已有缓存。'),
        ),
      )
    }

    function Panel() {
      ensureStyles()
      const [summary, setSummary] = useState(null)
      const [summaryError, setSummaryError] = useState('')
      const [summaryLoading, setSummaryLoading] = useState(true)
      const [repoName, setRepoName] = useState('')
      const [repoData, setRepoData] = useState(null)
      const [repoLoading, setRepoLoading] = useState(false)
      const [repoError, setRepoError] = useState('')
      const [view, setView] = useState('overview')
      const [orgLogin, setOrgLogin] = useState('')
      const [repoFrom, setRepoFrom] = useState('overview')
      const [searchQuery, setSearchQuery] = useState('')
      const [searchType, setSearchType] = useState('repositories')
      const [searchResults, setSearchResults] = useState([])
      const [searchTotal, setSearchTotal] = useState(0)
      const [searchPage, setSearchPage] = useState(1)
      const [searchLoading, setSearchLoading] = useState(false)
      const [searchError, setSearchError] = useState('')
      const [status, setStatus] = useState(null)
      const [capsuleOn, setCapsuleOn] = useState(capsuleEnabled())
      const [toast, setToast] = useState(null)
      const [notifSnap, setNotifSnap] = useState({ data: null, loading: false, error: '' })
      const [clock, setClock] = useState(Date.now())

      useEffect(() => {
        const id = window.setInterval(() => setClock(Date.now()), 1000)
        return () => window.clearInterval(id)
      }, [])
      const [, setLangTick] = useState(0)

      useEffect(() => subscribeNotif((snap) => setNotifSnap({ data: snap.data, loading: snap.loading, error: snap.error })), [])

      useEffect(() => {
        const open = () => { setView('notifications'); loadNotifications(true) }
        window.addEventListener('ghc-open-notifications', open)
        return () => window.removeEventListener('ghc-open-notifications', open)
      }, [])

      useEffect(() => {
        const sync = () => setLangTick((tick) => tick + 1)
        window.addEventListener('ghc-lang-change', sync)
        window.addEventListener('storage', sync)
        return () => {
          window.removeEventListener('ghc-lang-change', sync)
          window.removeEventListener('storage', sync)
        }
      }, [])
      const [query, setQuery] = useState('')
      const [sort, setSort] = useState('pushed')
      const [vis, setVis] = useState('all')
      const [modal, setModal] = useState(null)
      const [modalBusy, setModalBusy] = useState(false)
      const [form, setForm] = useState({ owner: '', name: '', description: '', private: false, autoInit: true, title: '', body: '' })
      const [refreshBusy, setRefreshBusy] = useState(false)

      const notify = (text, isError) => {
        setToast({ text, isError: !!isError })
        window.clearTimeout(notify.timer)
        notify.timer = window.setTimeout(() => setToast(null), 6000)
      }

      const loadSummary = useCallback(async (force) => {
        setSummaryLoading(true)
        setSummaryError('')
        try {
          const data = await request('/summary' + (force ? '?t=' + Date.now() : ''))
          setSummary(data)
        } catch (error) {
          setSummaryError(error.message)
        } finally {
          setSummaryLoading(false)
        }
      }, [])

      const loadStatus = useCallback(async () => {
        try {
          setStatus(await request('/status?t=' + Date.now()))
        } catch (error) {
          setStatus({ connected: false, source: 'none' })
        }
      }, [])

      const loadRepo = useCallback(async (fullName) => {
        setRepoLoading(true)
        setRepoError('')
        try {
          const data = await request('/repo?repo=' + encodeURIComponent(fullName) + '&part=base&t=' + Date.now())
          setRepoData(data)
        } catch (error) {
          setRepoError(error.message)
        } finally {
          setRepoLoading(false)
        }
      }, [])

      useEffect(() => subscribeRefresh(() => {
        loadSummary(true)
        loadNotifications(true)
      }), [loadSummary])

      const loadSearch = useCallback(async (q, page, type) => {
        const term = String(q || '').trim()
        if (!term) return
        const current = Math.max(1, Number(page) || 1)
        const kind = type || 'repositories'
        setSearchLoading(true)
        setSearchError('')
        setSearchType(kind)
        setView('search')
        try {
          const data = await request('/search?q=' + encodeURIComponent(term) + '&page=' + current + '&type=' + kind)
          setSearchQuery(term)
          setSearchPage(data.page || current)
          setSearchTotal(data.total || 0)
          setSearchResults((prev) => (current > 1 ? [...prev, ...(data.items || [])] : (data.items || [])))
        } catch (error) {
          const message = error && error.code === 'HTTP_404'
            ? '搜索服务还没生效：这里新增了 host 路由，需要完全退出并重开一次 DSH 后可用（重启后本会话还在）。'
            : error.message
          setSearchError(message)
        } finally {
          setSearchLoading(false)
        }
      }, [])

      const submitSearch = () => {
        const term = searchQuery.trim()
        if (!term) return
        setView('search')
        loadSearch(term, 1, searchType)
      }

      useEffect(() => {
        loadSummary()
        loadStatus()
      }, [loadSummary, loadStatus])

      useEffect(() => {
        const sync = () => setCapsuleOn(capsuleEnabled())
        window.addEventListener('ghc-capsule-change', sync)
        window.addEventListener('storage', sync)
        return () => {
          window.removeEventListener('ghc-capsule-change', sync)
          window.removeEventListener('storage', sync)
        }
      }, [])

      const refresh = async () => {
        setRefreshBusy(true)
        try {
          await loadSummary(true)
          if (view === 'repo' && repoName) await loadRepo(repoName)
          scheduleRefresh()
        } finally {
          setRefreshBusy(false)
        }
      }

      const openRepo = (fullName, from) => {
        setRepoFrom(from || view)
        setRepoName(fullName)
        const known = ((summary && summary.repos) || []).find((item) => item.fullName === fullName)
        setRepoData(known ? { repo: known, quota: (summary && summary.quota) || {}, fetchedAt: Date.now() } : null)
        setView('repo')
        loadRepo(fullName)
      }

      const openOrg = (login) => {
        setOrgLogin(login)
        setView('org')
      }

      const act = async (kind, payload) => {
        try {
          const data = await request('/action', {
            method: 'POST',
            body: JSON.stringify({ kind, repo: repoName, ...payload }),
          })
          notify(data.text || '完成')
          loadSummary(true)
        } catch (error) {
          notify(error.message, true)
        }
      }

      const markNotificationRead = async (id) => {
        try {
          await request('/action', { method: 'POST', body: JSON.stringify({ kind: 'read-notification', id }) })
          loadNotifications(true)
        } catch (error) {
          notify(error.message, true)
        }
      }

      const markAllNotificationsRead = async () => {
        try {
          const data = await request('/action', { method: 'POST', body: JSON.stringify({ kind: 'read-all-notifications' }) })
          notify(data.text || '完成')
          loadNotifications(true)
        } catch (error) {
          notify(error.message, true)
        }
      }

      const saveToken = async (token) => {
        const data = await request('/token', { method: 'POST', body: JSON.stringify({ token }) })
        setStatus({ connected: true, source: 'credential-store', account: data.account })
      }

      const openNewIssue = () => {
        setForm({ ...form, title: '', body: '' })
        setModal('issue')
      }

      const openNewRepo = () => {
        setForm({ ...form, owner: '', name: '', description: '', private: false, autoInit: true })
        setModal('repo')
      }

      const toggleCapsule = () => {
        setCapsuleEnabled(!capsuleOn)
        setCapsuleOn(!capsuleOn)
      }

      const submitModal = async () => {
        if (!modal) return
        setModalBusy(true)
        try {
          if (modal === 'issue') {
            if (!form.title.trim()) throw new Error('标题不能为空')
            const data = await request('/action', {
              method: 'POST',
              body: JSON.stringify({ kind: 'create-issue', repo: repoName, title: form.title, body: form.body || '' }),
            })
            notify(data.text || 'Issue 已创建')
            setModal(null)
            loadRepo(repoName)
          } else {
            if (!form.name.trim()) throw new Error('仓库名不能为空')
            const data = await request('/action', {
              method: 'POST',
              body: JSON.stringify({
                kind: 'create-repo',
                name: form.name.trim(),
                owner: form.owner,
                private: !!form.private,
                autoInit: form.autoInit !== false,
                description: form.description || '',
              }),
            })
            notify(data.text || '仓库已创建')
            setModal(null)
            loadSummary(true)
          }
        } catch (error) {
          notify(error.message, true)
        } finally {
          setModalBusy(false)
        }
      }

      const starRepo = async () => {
        await act('star', { starred: true })
      }

      const account = summary && summary.account
      const remainSeconds = REFRESH.nextAt ? Math.max(0, Math.ceil((REFRESH.nextAt - clock) / 1000)) : 0
      const remainLabel = remainSeconds ? Math.floor(remainSeconds / 60) + ':' + String(remainSeconds % 60).padStart(2, '0') : ''
      const refreshPill = remainLabel
        ? (LANG === 'en' ? 'Next ' + remainLabel : '下次刷新 ' + remainLabel)
        : (LANG === 'en' ? 'Auto refresh off' : '自动刷新已关闭')

      return h('div', { className: 'ghc-root' },
        h('div', { className: 'ghc-head' },
          account && account.avatarUrl
            ? h('img', { className: 'ghc-avatar', src: account.avatarUrl, alt: account.login })
            : h('div', { className: 'ghc-avatar' }),
          h('div', { className: 'ghc-head-main' },
            h('div', { className: 'ghc-title' }, account ? (account.name || '@' + account.login) : 'GitHub 控制台'),
            h('div', { className: 'ghc-sub' },
              account
                ? '@' + account.login + ' · ' + summary.account.publicRepos + ' 公开' + (summary.account.privateRepos ? ' · ' + summary.account.privateRepos + ' 私有' : '') + ' · ' + summary.orgs.length + ' 组织'
                : '账号 / 组织 / 仓库状态',
            ),
          ),
          h('span', { className: 'ghc-head-timer', title: '距离下次自动刷新' }, refreshPill),
          h('button', {
            className: 'ghc-iconbtn' + (notifSnap.data && notifSnap.data.unreadCount ? ' has-badge' : ''),
            style: { position: 'relative' },
            title: '通知',
            onClick: () => { setView('notifications'); loadNotifications(true) },
          },
            h(Icon, { name: 'bell' }),
            notifSnap.data && notifSnap.data.unreadCount
              ? h('span', { className: 'ghc-bell-badge' }, notifSnap.data.unreadCount > 99 ? '99+' : String(notifSnap.data.unreadCount))
              : null,
          ),
          h('button', { className: 'ghc-iconbtn', title: '刷新', onClick: refresh, disabled: refreshBusy }, h(Icon, { name: 'refresh' })),
          h('button', { className: 'ghc-iconbtn', title: '设置', onClick: () => setView(view === 'settings' ? 'overview' : 'settings') }, h(Icon, { name: 'gear' })),
        ),
        h('div', { className: 'ghc-searchbar' },
          h(Icon, { name: 'search', size: 13 }),
          h('input', {
            className: 'ghc-searchbar-input',
            placeholder: '搜索 GitHub：仓库 / Issue / 用户 / 代码',
            value: searchQuery,
            onChange: (e) => setSearchQuery(e.target.value),
            onKeyDown: (e) => { if (e.key === 'Enter') submitSearch() },
          }),
          h('select', {
            className: 'ghc-searchbar-type',
            value: searchType,
            onChange: (e) => {
              setSearchType(e.target.value)
              if (searchQuery.trim()) loadSearch(searchQuery, 1, e.target.value)
            },
          },
            h('option', { value: 'repositories' }, '仓库'),
            h('option', { value: 'issues' }, 'Issues'),
            h('option', { value: 'users' }, '用户'),
            h('option', { value: 'code' }, '代码'),
          ),
          h('button', { className: 'ghc-btn primary small', onClick: submitSearch, disabled: !searchQuery.trim() || searchLoading }, searchLoading ? '搜索中' : '搜索'),
        ),
        view === 'overview'
          ? h('div', { className: 'ghc-actions-bar' },
              h('button', { className: 'ghc-btn blue', onClick: refresh, disabled: refreshBusy },
                h(Icon, { name: 'refresh' }), refreshBusy ? '刷新中…' : '刷新数据'),
              h('button', { className: 'ghc-btn purple', onClick: openNewRepo }, '＋ 新建仓库'),
              h('button', {
                className: 'ghc-btn ' + (capsuleOn ? 'green' : 'amber'),
                onClick: toggleCapsule,
                title: capsuleOn ? '隐藏右下角悬浮胶囊' : '在右下角显示悬浮胶囊',
              }, capsuleOn ? '◉ 悬浮窗已显示' : '◌ 显示悬浮窗'),
            )
          : null,
        h('div', { className: 'ghc-scroll' },
          view === 'notifications'
            ? h(NotificationsView, {
                data: notifSnap.data,
                loading: notifSnap.loading,
                error: notifSnap.error,
                onBack: () => setView('overview'),
                onOpen: (url) => openExternal(url),
                onRead: markNotificationRead,
                onReadAll: markAllNotificationsRead,
                onRefresh: () => loadNotifications(true),
              })
            : view === 'settings'
            ? h(Settings, { status, onSaveToken: saveToken, onRefresh: () => { loadStatus(); loadSummary(true) }, onBack: () => setView('overview') })
            : view === 'search'
              ? h(SearchView, {
                  query: searchQuery,
                  type: searchType,
                  setType: setSearchType,
                  onSearch: (q, pg, t) => loadSearch(q, pg, t),
                  onBack: () => setView('overview'),
                  results: searchResults,
                  total: searchTotal,
                  page: searchPage,
                  loading: searchLoading,
                  error: searchError,
                  onOpenRepo: (fullName) => openRepo(fullName, 'search'),
                  onLoadMore: (q, pg, t) => loadSearch(q, pg, t),
                })
              : view === 'org'
              ? h(OrgView, {
                  org: summary && summary.orgs.find((item) => item.login === orgLogin),
                  repos: summary ? summary.repos.filter((repo) => repo.owner === orgLogin) : [],
                  onBack: () => { setView('overview'); setOrgLogin('') },
                  onOpenRepo: (fullName) => openRepo(fullName, 'org'),
                  onRefresh: refresh,
                })
              : view === 'repo'
              ? h(RepoView, {
                  data: repoData,
                  loading: repoLoading,
                  error: repoError,
                  onBack: () => { setView(repoFrom === 'org' ? 'org' : repoFrom === 'search' ? 'search' : 'overview'); setRepoName(''); setRepoData(null) },
                  onRefresh: () => loadRepo(repoName),
                  onAct: act,
                  onNewIssue: openNewIssue,
                  onStar: starRepo,
                })
              : h(Overview, {
                  summary,
                  loading: summaryLoading,
                  error: summaryError,
                  query,
                  setQuery,
                  sort,
                  setSort,
                  vis,
                  setVis,
                  onOpenRepo: (fullName) => openRepo(fullName, 'overview'),
                  onOpenOrg: openOrg,
                  onRefresh: refresh,
                  refreshBusy,
                }),
          toast ? h('div', { className: 'ghc-toast' + (toast.isError ? ' err' : '') }, toast.text) : null,
        ),
        modal === 'issue'
          ? h(Modal, { title: '在 ' + repoName + ' 新建 Issue', onClose: () => setModal(null), onOk: submitModal, okText: '创建', busy: modalBusy },
              h('div', { className: 'ghc-field' }, h('label', null, '标题'),
                h('input', { className: 'ghc-input', value: form.title, onChange: (e) => setForm({ ...form, title: e.target.value }) })),
              h('div', { className: 'ghc-field' }, h('label', null, '正文（可选）'),
                h('textarea', { className: 'ghc-textarea', value: form.body, onChange: (e) => setForm({ ...form, body: e.target.value }) })),
            )
          : null,
        modal === 'repo'
          ? h(Modal, { title: '新建仓库', onClose: () => setModal(null), onOk: submitModal, okText: '创建', busy: modalBusy },
              h('div', { className: 'ghc-field' }, h('label', null, '归属'),
                h('select', { className: 'ghc-select', value: form.owner, onChange: (e) => setForm({ ...form, owner: e.target.value }) },
                  h('option', { value: '' }, '我的账号' + (status && status.account ? '（' + status.account.login + '）' : '')),
                  ((summary && summary.orgs) || []).map((org) => h('option', { key: org.login, value: org.login }, org.login + '（组织）')),
                )),
              h('div', { className: 'ghc-field' }, h('label', null, '仓库名'),
                h('input', { className: 'ghc-input', value: form.name, onChange: (e) => setForm({ ...form, name: e.target.value }) })),
              h('div', { className: 'ghc-field' }, h('label', null, '简介（可选）'),
                h('input', { className: 'ghc-input', value: form.description, onChange: (e) => setForm({ ...form, description: e.target.value }) })),
              h('div', { className: 'ghc-field' },
                h('label', { className: 'ghc-check' },
                  h('input', { type: 'checkbox', checked: form.private, onChange: (e) => setForm({ ...form, private: e.target.checked }) }),
                  span(null, '私有仓库'),
                )),
              h('div', { className: 'ghc-field' },
                h('label', { className: 'ghc-check' },
                  h('input', { type: 'checkbox', checked: form.autoInit, onChange: (e) => setForm({ ...form, autoInit: e.target.checked }) }),
                  span(null, '初始化 README（推送已有项目时建议取消）'),
                )),
            )
          : null,
      )
    }

    function PanelTitle() {
      return h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 5 } },
        h(GuideIcon, { width: 12, height: 12 }),
        'GitHub 控制台',
      )
    }

    function apply(ctx) {
      ensureStyles()
      let seat
      try {
        seat = ctx.inject(['sidebarRightTabs', 'sidebarRight'], (injected) => {
          const tabs = injected.get('sidebarRightTabs')
          if (!tabs || typeof tabs.register !== 'function') return
          const disposeType = tabs.register({
            id: TAB_ID,
            kind: TAB_ID,
            priority: 'extension',
            title: () => 'GitHub 控制台',
            guide: [{ id: TAB_ID, order: 56, title: () => 'GitHub 控制台', icon: GuideIcon }],
          })
          const right = injected.get('sidebarRight')
          window.__GHC_OPEN_CONSOLE__ = () => {
            try {
              if (right && typeof right.openTab === 'function') right.openTab(TAB_ID)
              if (right && typeof right.isExpanded === 'function' && typeof right.toggleExpanded === 'function' && !right.isExpanded()) right.toggleExpanded()
            } catch (error) {}
          }
          const slots = injected.slots || ctx.slots
          if (!slots) return () => disposeType()
          const disposeBody = slots.inject('sidebar.right.pane.tab', () =>
            slots.register({ name: 'sidebar.right.pane.tab', key: TAB_ID, inject: (sessionId) => ({ sessionId }) }, Panel),
          )
          const disposeTitle = slots.inject('sidebar.right.pane.tab.title', () =>
            slots.register({ name: 'sidebar.right.pane.tab.title', key: TAB_ID }, PanelTitle),
          )
          const disposeCapsule = slots.inject('shell.overlay', () =>
            slots.register({ name: 'shell.overlay', id: 'github-console-capsule', order: 61 }, Capsule),
          )
          let disposed = false
          const dispose = () => {
            if (disposed) return
            disposed = true
            try { disposeCapsule() } catch (error) {}
            try { disposeTitle() } catch (error) {}
            try { disposeBody() } catch (error) {}
            try { disposeType() } catch (error) {}
          }
          if (typeof injected.effect === 'function') {
            injected.effect(() => dispose, 'github-console: native right sidebar tab')
            return
          }
          return dispose
        })
      } catch (error) {
        console.warn('[github-console] 右侧栏注册失败：', error)
      }
      return () => {
        try {
          if (seat && seat.dispose) seat.dispose()
        } catch (error) {}
      }
    }

    return { inject: ['slots'], apply }
  },
})
