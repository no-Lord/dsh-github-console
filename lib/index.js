/**
 * dsh-github-console · Host 半
 *
 * 给浏览器里的「GitHub 控制台」页签供数：账号 / 组织 / 仓库概况、
 * 单个仓库的 Issues / PR / Actions，以及常用的写操作（建仓、建 issue、
 * 评论、关 issue、合并 PR、重跑 CI、star）。
 *
 * 三条约束：
 *  - token 只待在 DSH credential store（记录 `dsh-github/token`），由 host 读取，
 *    不发给浏览器；没配就从环境变量兜底。
 *  - 所有写操作都走明确的白名单 action，返回给人看的文字摘要。
 *  - 只注册 /github-console/* 的精确路由，POST 做同源校验。
 */

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

const CRED_KEY = 'dsh-github/token'
const API_BASE = (process.env.GITHUB_API_URL || 'https://api.github.com').replace(/\/+$/, '')
const ROUTE_SUMMARY = '/github-console/api/summary'
const ROUTE_REPO = '/github-console/api/repo'
const ROUTE_ORG = '/github-console/api/org'
const ROUTE_SEARCH = '/github-console/api/search'
const ROUTE_BRANCHES = '/github-console/api/branches'
const ROUTE_TREE = '/github-console/api/tree'
const ROUTE_CACHE = '/github-console/api/cache'
const ROUTE_NOTIFICATIONS = '/github-console/api/notifications'

const DSH_HOME = process.env.DSH_HOME || join(homedir(), '.dsh')
const CACHE_ROOT = join(DSH_HOME, 'github-console', 'cache')
const CACHE_SETTINGS = join(DSH_HOME, 'github-console', 'settings.json')
const DEFAULT_MAX_MB = 200
const ROUTE_ACTION = '/github-console/api/action'
const ROUTE_STATUS = '/github-console/api/status'
const ROUTE_TOKEN = '/github-console/api/token'
const MAX_BODY = 128 * 1024
const CACHE_MS = 45_000

export const inject = ['webServer', 'timer']

class HttpError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

const json = (response, status, body) => {
  const text = JSON.stringify(body)
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  response.end(text)
}

const readBody = (request) =>
  new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    request.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY) {
        reject(new HttpError(413, 'BODY_TOO_LARGE', '请求体太大'))
        request.destroy()
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8')
      if (!raw) return resolve({})
      try {
        resolve(JSON.parse(raw))
      } catch {
        reject(new HttpError(400, 'BAD_JSON', '请求体不是合法 JSON'))
      }
    })
    request.on('error', reject)
  })

const sameOrigin = (request) => {
  const origin = request.headers.origin
  if (!origin) return true
  try {
    return new URL(origin).host === request.headers.host
  } catch {
    return false
  }
}

const describe = (data, status) => {
  if (data && typeof data === 'object' && typeof data.message === 'string' && data.message) {
    return data.message
  }
  if (status === 401) return 'token 无效或已过期'
  if (status === 403) return '权限不足或触发限流'
  if (status === 404) return '仓库/资源不存在'
  return 'GitHub 请求失败（HTTP ' + status + '）'
}

export function apply(ctx) {
  let lastRate = { limit: null, remaining: null, reset: null }
  let summaryCache = { at: 0, data: null }
  const repoCache = new Map()
  const branchCache = new Map()
  const treeCache = new Map()
  const TTL_BRANCH = 5 * 60 * 1000
  const TTL_TREE = 2 * 60 * 1000

  const cacheGet = (map, key, ttl) => {
    const hit = map.get(key)
    if (!hit) return null
    if (Date.now() - hit.at > ttl) {
      map.delete(key)
      return null
    }
    return hit.data
  }
  const cacheSet = (map, key, data) => {
    map.set(key, { at: Date.now(), data })
    if (map.size > 300) {
      const first = map.keys().next().value
      map.delete(first)
    }
  }

  let diskConfig = { enabled: true, maxMB: DEFAULT_MAX_MB }
  try {
    const saved = JSON.parse(readFileSync(CACHE_SETTINGS, 'utf8'))
    if (saved && saved.cache) {
      diskConfig.enabled = saved.cache.enabled !== false
      const mb = Number(saved.cache.maxMB)
      if (Number.isFinite(mb) && mb >= 20 && mb <= 4096) diskConfig.maxMB = Math.floor(mb)
    }
  } catch {
    /* 没有设置文件就用默认值 */
  }

  const saveDiskConfig = () => {
    try {
      mkdirSync(dirname(CACHE_SETTINGS), { recursive: true })
      writeFileSync(CACHE_SETTINGS, JSON.stringify({ cache: diskConfig }, null, 2))
    } catch {
      /* 配置写不进去不影响功能 */
    }
  }

  const walkCache = (dir, acc) => {
    let entries = []
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      return acc
    }
    for (const entry of entries) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walkCache(full, acc)
      else {
        try {
          const stat = statSync(full)
          acc.push({ path: full, size: stat.size, mtime: stat.mtimeMs })
        } catch {
          /* 忽略坏文件 */
        }
      }
    }
    return acc
  }

  const cacheUsage = () => {
    const files = walkCache(CACHE_ROOT, [])
    return { bytes: files.reduce((sum, f) => sum + f.size, 0), files: files.length }
  }

  const enforceDiskLimit = () => {
    if (!diskConfig.enabled) return
    const max = diskConfig.maxMB * 1024 * 1024
    const files = walkCache(CACHE_ROOT, [])
    let total = files.reduce((sum, f) => sum + f.size, 0)
    if (total <= max) return
    files.sort((a, b) => a.mtime - b.mtime)
    for (const file of files) {
      if (total <= max) break
      try {
        unlinkSync(file.path)
        total -= file.size
      } catch {
        /* 删不掉就跳过 */
      }
    }
  }

  const diskFile = (fullName, sha, clean) => {
    const [owner, repo] = fullName.split('/')
    const hash = createHash('sha1').update(clean).digest('hex').slice(0, 20)
    return join(CACHE_ROOT, owner, repo, sha, hash + '.json')
  }

  const readDiskTree = (fullName, sha, clean) => {
    if (!diskConfig.enabled) return null
    try {
      const saved = JSON.parse(readFileSync(diskFile(fullName, sha, clean), 'utf8'))
      if (saved && saved.data && saved.path === clean) return saved.data
    } catch {
      /* miss */
    }
    return null
  }

  const writeDiskTree = (fullName, sha, clean, data) => {
    if (!diskConfig.enabled) return
    try {
      const file = diskFile(fullName, sha, clean)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, JSON.stringify({ path: clean, at: Date.now(), data }))
      enforceDiskLimit()
    } catch {
      /* 写不进就算了 */
    }
  }



  const credentials = () => {
    try {
      const svc = ctx.get('credentials')
      if (svc && typeof svc.readRecord === 'function') return svc
    } catch {
      /* 没有这个服务就算了 */
    }
    return undefined
  }

  async function readToken() {
    const store = credentials()
    if (store) {
      try {
        const record = await store.readRecord(CRED_KEY)
        if (record && record.kind === 'api-key' && record.key) {
          return { token: record.key, source: 'credential-store' }
        }
      } catch {
        /* 读坏了当没配 */
      }
    }
    const env = (process.env.GITHUB_TOKEN || '').trim() || (process.env.GH_TOKEN || '').trim()
    if (env) return { token: env, source: 'env' }
    return { token: '', source: 'none' }
  }

  async function saveToken(token) {
    const store = credentials()
    if (!store || typeof store.modifyRecord !== 'function') {
      throw new HttpError(503, 'NO_STORE', 'DSH 的 credential store 不可用，请在对话里用 github_auth login')
    }
    await store.modifyRecord(CRED_KEY, () => ({ kind: 'api-key', key: token }))
  }

  async function gh(path, init = {}) {
    const { token } = await readToken()
    if (!token) {
      throw new HttpError(
        401,
        'NO_TOKEN',
        '未连接 GitHub：先在对话里执行 github_auth login，或在本面板「设置」里粘贴 token',
      )
    }
    let response
    try {
      response = await fetch(API_BASE + path, {
        ...init,
        headers: {
          authorization: 'Bearer ' + token,
          accept: 'application/vnd.github+json',
          'user-agent': 'dsh-github-console',
          ...(init.headers || {}),
        },
      })
    } catch (error) {
      throw new HttpError(502, 'NETWORK', '连不上 GitHub：' + (error && error.message ? error.message : error))
    }
    const limit = response.headers.get('x-ratelimit-limit')
    const remaining = response.headers.get('x-ratelimit-remaining')
    const reset = response.headers.get('x-ratelimit-reset')
    if (limit) lastRate = { limit: Number(limit), remaining: Number(remaining), reset: Number(reset) }
    const raw = await response.text()
    let data = null
    if (raw) {
      try {
        data = JSON.parse(raw)
      } catch {
        data = raw
      }
    }
    if (!response.ok) {
      throw new HttpError(response.status, 'GITHUB_' + response.status, describe(data, response.status))
    }
    return data
  }

  const scopes = (response) => {
    const header = response.headers.get('x-oauth-scopes')
    return header ? header.split(',').map((s) => s.trim()).filter(Boolean) : []
  }

  const repoShape = (repo) => ({
    fullName: repo.full_name,
    name: repo.name,
    owner: repo.owner && repo.owner.login,
    private: !!repo.private,
    stars: repo.stargazers_count || 0,
    forks: repo.forks_count || 0,
    openIssues: repo.open_issues_count || 0,
    watchers: repo.watchers_count || 0,
    language: repo.language || '',
    description: repo.description || '',
    defaultBranch: repo.default_branch || 'main',
    htmlUrl: repo.html_url,
    updatedAt: repo.updated_at,
    pushedAt: repo.pushed_at,
    archived: !!repo.archived,
    topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 6) : [],
  })

  const issueShape = (item) => ({
    number: item.number,
    title: item.title,
    user: item.user && item.user.login,
    avatar: item.user && item.user.avatar_url,
    comments: item.comments || 0,
    state: item.state,
    labels: (item.labels || []).map((l) => (typeof l === 'string' ? l : l.name)).filter(Boolean),
    createdAt: item.created_at,
    updatedAt: item.updated_at,
    htmlUrl: item.html_url,
    isPull: !!item.pull_request,
  })

  async function summary() {
    if (summaryCache.data && Date.now() - summaryCache.at < CACHE_MS) return summaryCache.data
    const [user, orgs, repos] = await Promise.all([
      gh('/user'),
      gh('/user/orgs?per_page=100'),
      gh('/user/repos?per_page=100&sort=pushed&affiliation=owner,collaborator,organization_member'),
    ])
    const data = {
      fetchedAt: Date.now(),
      account: {
        login: user.login,
        name: user.name || '',
        avatarUrl: user.avatar_url,
        htmlUrl: user.html_url,
        publicRepos: user.public_repos || 0,
        privateRepos: user.total_private_repos ?? user.owned_private_repos ?? 0,
        followers: user.followers || 0,
        following: user.following || 0,
      },
      orgs: orgs.map((o) => ({
        login: o.login,
        name: o.name || '',
        avatarUrl: o.avatar_url,
        description: o.description || '',
        url: o.html_url,
        publicRepos: o.public_repos || 0,
        location: o.location || '',
        blog: o.blog || '',
        isVerified: !!o.is_verified,
      })),
      repos: repos.map(repoShape),
      quota: { ...lastRate },
    }
    summaryCache = { at: Date.now(), data }
    return data
  }

  async function repoDetail(fullName, part) {
    const kind = ['base', 'issues', 'pulls', 'actions', 'commits', 'all'].includes(part) ? part : 'all'
    const cacheKey = fullName + '|' + kind
    const hit = repoCache.get(cacheKey)
    if (hit && Date.now() - hit.at < 20_000) return hit.data

    const data = { fetchedAt: Date.now(), quota: { ...lastRate } }

    if (kind === 'base' || kind === 'all') {
      data.repo = repoShape(await gh('/repos/' + fullName))
    }
    if (kind === 'issues' || kind === 'all') {
      const issues = await gh('/repos/' + fullName + '/issues?state=open&per_page=30&sort=updated')
      data.issues = (issues || []).filter((i) => !i.pull_request).map(issueShape)
    }
    if (kind === 'pulls' || kind === 'all') {
      const pulls = await gh('/repos/' + fullName + '/pulls?state=open&per_page=30&sort=updated')
      data.pulls = (pulls || []).map((p) => ({
        number: p.number,
        title: p.title,
        user: p.user && p.user.login,
        avatar: p.user && p.user.avatar_url,
        draft: !!p.draft,
        createdAt: p.created_at,
        updatedAt: p.updated_at,
        htmlUrl: p.html_url,
        head: p.head && p.head.ref,
        base: p.base && p.base.ref,
        mergeable: p.mergeable,
      }))
    }
    if (kind === 'actions' || kind === 'all') {
      const runs = await gh('/repos/' + fullName + '/actions/runs?per_page=6').catch(() => ({ workflow_runs: [] }))
      data.runs = ((runs && runs.workflow_runs) || []).map((r) => ({
        id: r.id,
        name: r.name || r.display_title || 'workflow',
        status: r.status,
        conclusion: r.conclusion,
        event: r.event,
        branch: r.head_branch,
        createdAt: r.created_at,
        htmlUrl: r.html_url,
      }))
    }
    if (kind === 'commits' || kind === 'all') {
      const commits = await gh('/repos/' + fullName + '/commits?per_page=8').catch(() => [])
      data.commits = (commits || []).map((c) => ({
        sha: (c.sha || '').slice(0, 7),
        message: (c.commit && c.commit.message ? c.commit.message : '').split('\n')[0],
        author: (c.author && c.author.login) || (c.commit && c.commit.author && c.commit.author.name) || '',
        date: c.commit && c.commit.author && c.commit.author.date,
        htmlUrl: c.html_url,
      }))
    }

    repoCache.set(cacheKey, { at: Date.now(), data })
    return data
  }

  const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/
  const requireRepo = (value) => {
    if (typeof value !== 'string' || !REPO_RE.test(value)) {
      throw new HttpError(400, 'BAD_REPO', 'repo 需要是 owner/name')
    }
    return value
  }

  async function orgDetail(login) {
    if (!/^[A-Za-z0-9_.-]+$/.test(login)) {
      throw new HttpError(400, 'BAD_ORG', '组织名不合法')
    }
    const [org, repos] = await Promise.all([
      gh('/orgs/' + login),
      gh('/orgs/' + login + '/repos?per_page=100&sort=pushed'),
    ])
    return {
      fetchedAt: Date.now(),
      org: {
        login: org.login,
        name: org.name || '',
        avatarUrl: org.avatar_url,
        description: org.description || '',
        htmlUrl: org.html_url,
        publicRepos: org.public_repos || 0,
        location: org.location || '',
        blog: org.blog || '',
        email: org.email || '',
        twitter: org.twitter_username || '',
        isVerified: !!org.is_verified,
      },
      repos: (repos || []).map(repoShape),
      quota: { ...lastRate },
    }
  }

  async function searchRepos(query, page, type) {
    const q = String(query || '').trim()
    if (!q) throw new HttpError(400, 'EMPTY_QUERY', '请输入搜索词')
    if (q.length > 256) throw new HttpError(400, 'QUERY_TOO_LONG', '搜索词太长')
    const kind = ['repositories', 'issues', 'users', 'code'].includes(type) ? type : 'repositories'
    const current = Math.max(1, Math.min(10, Number(page) || 1))
    const common = '&per_page=20&page=' + current
    const enc = encodeURIComponent(q)

    if (kind === 'issues') {
      const data = await gh('/search/issues?q=' + enc + '&sort=updated&order=desc' + common)
      return {
        type: kind,
        total: data.total_count || 0,
        page: current,
        items: (data.items || []).map((it) => ({
          number: it.number,
          title: it.title,
          state: it.state,
          repo: (it.repository_url || '').replace('https://api.github.com/repos/', ''),
          user: it.user && it.user.login,
          comments: it.comments || 0,
          updatedAt: it.updated_at,
          htmlUrl: it.html_url,
          isPull: !!it.pull_request,
        })),
        rate: { ...lastRate },
      }
    }

    if (kind === 'users') {
      const data = await gh('/search/users?q=' + enc + common)
      return {
        type: kind,
        total: data.total_count || 0,
        page: current,
        items: (data.items || []).map((it) => ({
          login: it.login,
          avatarUrl: it.avatar_url,
          htmlUrl: it.html_url,
          type: it.type,
        })),
        rate: { ...lastRate },
      }
    }

    if (kind === 'code') {
      const data = await gh('/search/code?q=' + enc + common)
      return {
        type: kind,
        total: data.total_count || 0,
        page: current,
        items: (data.items || []).map((it) => ({
          name: it.name,
          path: it.path,
          repo: it.repository && it.repository.full_name,
          htmlUrl: it.html_url,
        })),
        rate: { ...lastRate },
      }
    }

    const data = await gh('/search/repositories?q=' + enc + '&sort=stars&order=desc' + common)
    return {
      type: kind,
      total: data.total_count || 0,
      page: current,
      items: (data.items || []).map(repoShape),
      rate: { ...lastRate },
    }
  }

  async function listBranches(fullName, force) {
    if (!force) {
      const hit = cacheGet(branchCache, fullName, TTL_BRANCH)
      if (hit) return hit
    }
    const data = await gh('/repos/' + fullName + '/branches?per_page=100')
    const list = (data || []).map((b) => ({ name: b.name, sha: b.commit && b.commit.sha, protected: !!b.protected }))
    cacheSet(branchCache, fullName, list)
    return list
  }

  async function readTree(fullName, ref, pathValue, force) {
    const clean = String(pathValue || '').replace(/^\/+|\/+$/g, '')
    const cacheKey = fullName + '|' + (ref || '') + '|' + clean
    const immutable = /^[0-9a-f]{40}$/i.test(ref || '')
    const ttl = immutable ? Number.POSITIVE_INFINITY : TTL_TREE
    if (!force) {
      const hit = cacheGet(treeCache, cacheKey, ttl)
      if (hit) return hit
      if (immutable) {
        const disk = readDiskTree(fullName, ref, clean)
        if (disk) {
          cacheSet(treeCache, cacheKey, disk)
          return disk
        }
      }
    }
    const encoded = clean
      ? clean.split('/').map((part) => encodeURIComponent(part)).join('/')
      : ''
    const query = ref ? '?ref=' + encodeURIComponent(ref) : ''
    const data = await gh('/repos/' + fullName + '/contents/' + encoded + query)

    if (Array.isArray(data)) {
      const entries = data
        .map((e) => ({ name: e.name, path: e.path, type: e.type, size: e.size || 0 }))
        .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1))
      const result = { type: 'dir', path: clean, entries }
      cacheSet(treeCache, cacheKey, result)
      if (immutable) writeDiskTree(fullName, ref, clean, result)
      return result
    }

    if (data && data.type === 'file') {
      const size = data.size || 0
      let content = ''
      let binary = false
      let truncated = false
      let tooLarge = false
      if (data.content && data.encoding === 'base64') {
        const buffer = Buffer.from(data.content, 'base64')
        if (buffer.includes(0)) binary = true
        else {
          content = buffer.toString('utf8')
          if (content.length > 200000) {
            content = content.slice(0, 200000)
            truncated = true
          }
        }
      } else if (size > 0) {
        tooLarge = true
      }
      const result = {
        type: 'file',
        name: data.name,
        path: data.path,
        size,
        sha: data.sha,
        htmlUrl: data.html_url,
        binary,
        truncated,
        tooLarge,
        content,
      }
      cacheSet(treeCache, cacheKey, result)
      if (immutable) writeDiskTree(fullName, ref, clean, result)
      return result
    }

    return {
      type: 'other',
      path: clean,
      name: (data && data.name) || clean,
      htmlUrl: (data && data.html_url) || null,
    }
  }

  let notificationsCache = { at: 0, data: null }

  const notificationUrl = (item) => {
    const repo = item.repository && item.repository.html_url
    const subject = item.subject || {}
    const apiUrl = subject.url || ''

    const thread = apiUrl.match(/\/repos\/[^/]+\/[^/]+\/(issues|pulls|discussions)\/(\d+)/)
    if (thread && repo) {
      const kind = thread[1] === 'pulls' ? 'pull' : thread[1]
      let url = repo + '/' + kind + '/' + thread[2]
      const comment = String(subject.latest_comment_url || '').match(/\/issues\/comments\/(\d+)/)
      if (comment) url += '#issuecomment-' + comment[1]
      return url
    }

    const commit = apiUrl.match(/\/repos\/[^/]+\/[^/]+\/commits\/([0-9a-f]{7,40})/i)
    if (commit && repo) return repo + '/commit/' + commit[1]

    const pathByType = {
      CheckSuite: '/actions',
      WorkflowRun: '/actions',
      Release: '/releases',
      Discussion: '/discussions',
      RepositoryVulnerabilityAlert: '/security/dependabot',
      SecurityAlert: '/security',
      Deployment: '/deployments',
      RepositoryInvitation: '',
    }
    if (subject.type && Object.prototype.hasOwnProperty.call(pathByType, subject.type) && repo) {
      return repo + pathByType[subject.type]
    }

    return subject.latest_comment_url || repo || 'https://github.com/notifications'
  }

  const normalizeNotification = (item) => ({
    id: item.id,
    unread: !!item.unread,
    reason: item.reason || '',
    type: (item.subject && item.subject.type) || '',
    title: (item.subject && item.subject.title) || '(no title)',
    repo: (item.repository && item.repository.full_name) || '',
    repoUrl: (item.repository && item.repository.html_url) || '',
    updatedAt: item.updated_at,
    url: notificationUrl(item),
  })

  async function listNotifications(force) {
    if (!force && notificationsCache.data && Date.now() - notificationsCache.at < 60_000) return notificationsCache.data
    const unreadRaw = await gh('/notifications?all=false&per_page=50').catch(() => [])
    const recentRaw = await gh('/notifications?all=true&per_page=20').catch(() => [])
    const seen = new Set()
    const items = []
    for (const raw of [].concat(unreadRaw || [], recentRaw || [])) {
      if (!raw || seen.has(raw.id)) continue
      seen.add(raw.id)
      items.push(normalizeNotification(raw))
    }
    items.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
    const data = {
      unreadCount: (unreadRaw || []).filter((n) => n && n.unread).length || (unreadRaw || []).length,
      items: items.slice(0, 40),
      fetchedAt: Date.now(),
    }
    notificationsCache = { at: Date.now(), data }
    return data
  }

  async function runAction(payload) {
    const kind = payload && payload.kind
    const repo = payload && payload.repo ? requireRepo(payload.repo) : ''
    const text = (value, field) => {
      if (typeof value !== 'string' || !value.trim()) {
        throw new HttpError(400, 'MISSING_' + field, '缺少 ' + field)
      }
      return value.trim()
    }

    if (kind === 'read-notification') {
      const id = String(payload.id || '')
      if (!/^\d+$/.test(id)) throw new HttpError(400, 'BAD_ID', '无效的通知 id')
      await gh('/notifications/threads/' + id, { method: 'PATCH' })
      notificationsCache = { at: 0, data: null }
      return '已标为已读'
    }
    if (kind === 'read-all-notifications') {
      await gh('/notifications', { method: 'PUT', body: JSON.stringify({ last_read_at: new Date().toISOString() }) })
      notificationsCache = { at: 0, data: null }
      return '通知已全部标为已读'
    }
    switch (kind) {
      case 'create-issue': {
        const title = text(payload.title, 'title')
        const body = typeof payload.body === 'string' ? payload.body : ''
        const created = await gh('/repos/' + repo + '/issues', {
          method: 'POST',
          body: JSON.stringify({ title, body }),
        })
        summaryCache = { at: 0, data: null }
        return '# ' + repo + ' #' + created.number + ' ' + created.title + '\n' + created.html_url
      }
      case 'comment': {
        const number = Number(payload.number)
        const body = text(payload.body, 'body')
        if (!Number.isInteger(number) || number <= 0) throw new HttpError(400, 'BAD_NUMBER', 'issue 编号不对')
        const created = await gh('/repos/' + repo + '/issues/' + number + '/comments', {
          method: 'POST',
          body: JSON.stringify({ body }),
        })
        return '# ' + repo + ' #' + number + ' 评论已发布\n' + created.html_url
      }
      case 'close-issue': {
        const number = Number(payload.number)
        if (!Number.isInteger(number) || number <= 0) throw new HttpError(400, 'BAD_NUMBER', 'issue 编号不对')
        const updated = await gh('/repos/' + repo + '/issues/' + number, {
          method: 'PATCH',
          body: JSON.stringify({ state: 'closed' }),
        })
        return '# ' + repo + ' #' + number + ' 已关闭\n' + updated.html_url
      }
      case 'merge-pr': {
        const number = Number(payload.number)
        const method = payload.method === 'squash' || payload.method === 'rebase' ? payload.method : 'merge'
        if (!Number.isInteger(number) || number <= 0) throw new HttpError(400, 'BAD_NUMBER', 'PR 编号不对')
        const merged = await gh('/repos/' + repo + '/pulls/' + number + '/merge', {
          method: 'PUT',
          body: JSON.stringify({ merge_method: method }),
        })
        summaryCache = { at: 0, data: null }
        return '# ' + repo + ' #' + number + ' 已合并（' + method + '）\n' + (merged.sha || '')
      }
      case 'rerun': {
        const runId = Number(payload.runId)
        if (!Number.isInteger(runId) || runId <= 0) throw new HttpError(400, 'BAD_RUN', 'run id 不对')
        await gh('/repos/' + repo + '/actions/runs/' + runId + '/rerun', { method: 'POST' })
        return '# ' + repo + ' CI run ' + runId + ' 已触发重跑'
      }
      case 'star': {
        const starred = payload.starred !== false
        await gh('/user/starred/' + repo, { method: starred ? 'PUT' : 'DELETE' })
        return starred ? '已 star ' + repo : '已取消 star ' + repo
      }
      case 'create-repo': {
        const name = text(payload.name, 'name')
        if (!/^[A-Za-z0-9_.-]+$/.test(name)) throw new HttpError(400, 'BAD_NAME', '仓库名只能用字母数字 . _ -')
        const owner = typeof payload.owner === 'string' && payload.owner.trim() ? payload.owner.trim() : ''
        const body = {
          name,
          private: payload.private === true,
          description: typeof payload.description === 'string' ? payload.description : '',
          auto_init: payload.autoInit !== false,
        }
        const created = await gh(owner ? '/orgs/' + owner + '/repos' : '/user/repos', {
          method: 'POST',
          body: JSON.stringify(body),
        })
        summaryCache = { at: 0, data: null }
        return '# 仓库已创建\n' + created.html_url + '\n克隆：' + created.clone_url
      }
      default:
        throw new HttpError(400, 'BAD_ACTION', '未知操作：' + String(kind))
    }
  }

  const wrap = (handler) => async (request, response) => {
    try {
      await handler(request, response)
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500
      const code = error instanceof HttpError ? error.code : 'INTERNAL'
      const message = error && error.message ? error.message : String(error)
      json(response, status, { ok: false, error: { code, message } })
    }
  }

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_STATUS,
      handler: wrap(async (request, response) => {
        if (request.method !== 'GET') return json(response, 405, { ok: false, error: { code: 'METHOD', message: 'GET only' } })
        const { token, source } = await readToken()
        let account = null
        if (token) {
          try {
            const user = await gh('/user')
            account = { login: user.login, name: user.name || '', avatarUrl: user.avatar_url }
          } catch {
            account = null
          }
        }
        json(response, 200, { ok: true, connected: !!token, source, account, quota: { ...lastRate } })
      }),
    }),
  )

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_SUMMARY,
      handler: wrap(async (request, response) => {
        if (request.method !== 'GET') return json(response, 405, { ok: false, error: { code: 'METHOD', message: 'GET only' } })
        const data = await summary()
        json(response, 200, { ok: true, ...data })
      }),
    }),
  )

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_REPO,
      handler: wrap(async (request, response) => {
        if (request.method !== 'GET') return json(response, 405, { ok: false, error: { code: 'METHOD', message: 'GET only' } })
        const url = new URL(request.url, 'http://localhost')
        const repo = requireRepo(url.searchParams.get('repo') || '')
        const data = await repoDetail(repo, url.searchParams.get('part') || 'all')
        json(response, 200, { ok: true, ...data })
      }),
    }),
  )

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_BRANCHES,
      handler: wrap(async (request, response) => {
        if (request.method !== 'GET') return json(response, 405, { ok: false, error: { code: 'METHOD', message: 'GET only' } })
        const url = new URL(request.url, 'http://localhost')
        const repo = requireRepo(url.searchParams.get('repo') || '')
        json(response, 200, { ok: true, branches: await listBranches(repo, url.searchParams.get('force') === '1') })
      }),
    }),
  )

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_TREE,
      handler: wrap(async (request, response) => {
        if (request.method !== 'GET') return json(response, 405, { ok: false, error: { code: 'METHOD', message: 'GET only' } })
        const url = new URL(request.url, 'http://localhost')
        const repo = requireRepo(url.searchParams.get('repo') || '')
        const ref = url.searchParams.get('ref') || ''
        const pathValue = url.searchParams.get('path') || ''
        const data = await readTree(repo, ref, pathValue, url.searchParams.get('force') === '1')
        json(response, 200, { ok: true, ...data })
      }),
    }),
  )

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_NOTIFICATIONS,
      handler: wrap(async (request, response) => {
        if (request.method !== 'GET') return json(response, 405, { ok: false, error: { code: 'METHOD', message: 'GET only' } })
        const url = new URL(request.url, 'http://localhost')
        const data = await listNotifications(url.searchParams.get('force') === '1')
        json(response, 200, { ok: true, ...data })
      }),
    }),
  )

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_CACHE,
      handler: wrap(async (request, response) => {
        const url = new URL(request.url, 'http://localhost')
        if (request.method === 'GET') {
          const usage = cacheUsage()
          return json(response, 200, { ok: true, enabled: diskConfig.enabled, maxMB: diskConfig.maxMB, usedBytes: usage.bytes, files: usage.files })
        }
        if (request.method !== 'POST') return json(response, 405, { ok: false, error: { code: 'METHOD', message: 'GET/POST only' } })
        if (!sameOrigin(request)) return json(response, 403, { ok: false, error: { code: 'ORIGIN', message: 'same-origin only' } })
        const payload = await readBody(request)
        if (payload.clear === true) {
          try {
            rmSync(CACHE_ROOT, { recursive: true, force: true })
          } catch {
            /* ignore */
          }
          treeCache.clear()
        }
        const wasEnabled = diskConfig.enabled
        if (typeof payload.enabled === 'boolean') diskConfig.enabled = payload.enabled
        const mb = Number(payload.maxMB)
        if (Number.isFinite(mb) && mb >= 20 && mb <= 4096) diskConfig.maxMB = Math.floor(mb)
        saveDiskConfig()
        if (wasEnabled && diskConfig.enabled === false) {
          try {
            rmSync(CACHE_ROOT, { recursive: true, force: true })
          } catch {
            /* ignore */
          }
          treeCache.clear()
        }
        enforceDiskLimit()
        const usage = cacheUsage()
        json(response, 200, { ok: true, enabled: diskConfig.enabled, maxMB: diskConfig.maxMB, usedBytes: usage.bytes, files: usage.files })
      }),
    }),
  )

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_SEARCH,
      handler: wrap(async (request, response) => {
        if (request.method !== 'GET') return json(response, 405, { ok: false, error: { code: 'METHOD', message: 'GET only' } })
        const url = new URL(request.url, 'http://localhost')
        const data = await searchRepos(url.searchParams.get('q') || '', url.searchParams.get('page') || '1', url.searchParams.get('type') || 'repositories')
        json(response, 200, { ok: true, ...data })
      }),
    }),
  )

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_ORG,
      handler: wrap(async (request, response) => {
        if (request.method !== 'GET') return json(response, 405, { ok: false, error: { code: 'METHOD', message: 'GET only' } })
        const url = new URL(request.url, 'http://localhost')
        const login = (url.searchParams.get('org') || '').trim()
        const data = await orgDetail(login)
        json(response, 200, { ok: true, ...data })
      }),
    }),
  )

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_ACTION,
      handler: wrap(async (request, response) => {
        if (request.method !== 'POST') return json(response, 405, { ok: false, error: { code: 'METHOD', message: 'POST only' } })
        if (!sameOrigin(request)) return json(response, 403, { ok: false, error: { code: 'ORIGIN', message: 'same-origin only' } })
        const payload = await readBody(request)
        const text = await runAction(payload)
        json(response, 200, { ok: true, text })
      }),
    }),
  )

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_TOKEN,
      handler: wrap(async (request, response) => {
        if (request.method !== 'POST') return json(response, 405, { ok: false, error: { code: 'METHOD', message: 'POST only' } })
        if (!sameOrigin(request)) return json(response, 403, { ok: false, error: { code: 'ORIGIN', message: 'same-origin only' } })
        const payload = await readBody(request)
        const token = typeof payload.token === 'string' ? payload.token.trim() : ''
        if (!/^(ghp_|github_pat_|gho_|ghu_|ghs_)/.test(token)) {
          throw new HttpError(400, 'BAD_TOKEN', '看起来不是 GitHub token（应以 ghp_ / github_pat_ 开头）')
        }
        await saveToken(token)
        summaryCache = { at: 0, data: null }
        const user = await gh('/user')
        json(response, 200, { ok: true, account: { login: user.login, name: user.name || '', avatarUrl: user.avatar_url } })
      }),
    }),
  )
}