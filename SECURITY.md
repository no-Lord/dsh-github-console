# Security Policy

## Supported versions

| Version | Supported |
|---|---|
| 0.1.x | yes |

## Reporting a vulnerability

Please do not open a public issue for security problems. Use GitHub's private vulnerability reporting (Security -> Report a vulnerability) or contact the maintainer directly.

We aim to reply within 3 working days.

## How the plugin handles credentials

- The GitHub token is read at runtime from the DSH credential store (record `dsh-github/token`).
- The token never reaches the browser: the host proxies every GitHub request and returns only normalized JSON.
- The token is never written to the repository, logs, cache files, or the disk cache.
- Only `/github-console/*` routes are registered, and POST requests are same-origin checked.

## Permissions the plugin uses

- Reads repositories, issues, pull requests, commits, actions runs and notifications that the token can see.
- Writes only after an explicit user action: create issue, comment, close issue, merge PR, re-run workflow, star, create repository, mark notifications read.
- Caches visited file content under `~/.dsh/github-console/cache`, keyed by commit SHA; it can be cleared or disabled in settings.

## Threat model notes

- Anything the token can access, the plugin can display. Use a dedicated token with the smallest scope that fits.
- The plugin does not execute repository content; code preview is plain text.
