# dsh-github-console

[简体中文](README.md) | English

A GitHub console for the DeepSeek Harness (DSH) right sidebar: account / org / repo dashboards plus common actions, without leaving DSH.

![Overview](docs/en-overview.png)

![Settings](docs/en-settings.png)

## Install

Requires DSH 0.2.x (verified on 0.2.2-rc.5) and Node >= 22.

    dsh plugin --profile desktop add github:no-Lord/dsh-github-console

Replace desktop with the profile you actually use (web / headless / ...). Fully quit and reopen DSH afterwards; a "GitHub Console" entry appears in the right sidebar guide.

Or install the prebuilt tarball from the GitHub Release (no build step, no npm):

    dsh plugin --profile desktop add https://github.com/no-Lord/dsh-github-console/releases/download/v0.1.0/dsh-github-console-0.1.0.tgz

### Token

No token is hardcoded. The host reads it from the DSH credential store (record dsh-github/token) and never sends it to the browser. Two ways to configure:

- Panel settings (gear icon) -> paste the token -> Save;
- `github_auth login` from a chat session.

Suggested permissions: classic token with repo + workflow; fine-grained with Contents RW, Issues RW, Pull requests RW, Actions RW, Metadata R.

### Uninstall

    dsh plugin --profile desktop remove dsh-github-console

## Compatibility

| Item | Version |
|---|---|
| DSH | verified on 0.2.2-rc.5; declares `engines.dsh: >=0.2.0 <0.3.0` |
| Node | >= 22 |
| Platform | web client (right sidebar tab + floating capsule) |

## Permissions and security

- The token is read from the DSH credential store (record `dsh-github/token`); the host proxies requests and never exposes it to the browser.
- Reads repos, issues, PRs, commits, actions runs and notifications within the token's visibility.
- Writes happen only after explicit clicks: create issue, comment, close issue, merge PR, re-run, star, create repository, mark notifications read.
- File cache lives in `~/.dsh/github-console/cache`, keyed by commit SHA; it can be cleared or disabled in settings.
- Code preview is plain text; repository content is never executed.

## Features

- Overview: account, public/private repo counts, orgs, API quota, total stars and open issues
- Org page: click an org name to see its profile and repositories
- Global search: a persistent search bar with repositories / issues / users / code, star-sorted, GitHub query syntax such as language:/stars:
- Repository list: local filter, sort by recent push / stars / issues / name, public/private filter, explicit Public/Private badges
- Repository detail: stats; Files tab with a split view (file/directory list on the left, code preview on the right, click to switch instantly) and branch switcher; Issues; PRs; Actions (re-run); commits
- Actions: create repository (personal or org, private/public), create/close issues, merge PRs, re-run CI, star, open on GitHub
- Floating capsule (optional): a draggable pill showing repo/star/issue counts; expandable card with recent repos, minimize, hide
- File cache: content-addressed by commit SHA, stored on disk, with a size limit and automatic eviction; configurable in settings
- Notifications: unread badge on the header bell + a notifications view (unread/recent, mark one/all as read), one shared refresh timer (default 1 hour) for console, capsule and notifications; the floating capsule mirrors the unread count
- Settings: connection status and token source, replace token, where to get a token, cache controls, language switch (Chinese / English, applied instantly), code preview toggle

## Data and security

- The token lives only in the DSH credential store; the host proxies GitHub and never exposes it to the browser
- Only exact routes under /github-console/* are registered; POST requests are same-origin checked
- The same token is shared with the github_* tools in chat

## Structure

- lib/index.js - host half: webServer routes, GitHub REST proxy, credential store, disk cache
- client.js - client half: a window.__ModuleLoader__ bundle registering the right-sidebar tab and guide entry
- cordis.patch.yml - host plugin insertion

## Routes

| Method | Path | Purpose |
|---|---|---|
| GET | /github-console/api/summary | account + orgs + repos + quota |
| GET | /github-console/api/repo?repo=owner/name | repo detail + issues/pulls/runs/commits |
| GET | /github-console/api/branches?repo=owner/name | branch list |
| GET | /github-console/api/tree?repo=owner/name&ref=&path= | directory listing / file content |
| GET | /github-console/api/search?q=&type= | repositories / issues / users / code search |
| GET | /github-console/api/notifications | unread + recent notifications |
| GET/POST | /github-console/api/cache | disk cache status / limit, toggle, clear |
| POST | /github-console/api/action | allowlisted write actions |
| GET | /github-console/api/status | connection status |
| POST | /github-console/api/token | save token to the credential store |

## Caching

Directories and files are cached by repo | commit SHA | path. Git guarantees that content under one commit never changes, so entries for a given SHA never expire. The branch list uses a short TTL (5 min host / 2 min client), and the refresh button re-resolves the branch head; only a new commit triggers a download.

Disk cache lives in ~/.dsh/github-console/cache; when the configured limit is exceeded the least-recently-used files are evicted. Disabling the disk cache clears existing files automatically.

## Known limits

- Star only adds a star (no unstar) to avoid accidental clicks
- Repository list takes up to 100 repos; issues/PRs up to 30 each
- PR merge uses squash
- Requires the sidebarRightTabs service from DSH 0.2.x (verified on 0.2.2-rc.5)

## License

MIT, see [LICENSE](LICENSE).