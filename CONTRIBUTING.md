# Contributing

## Development

This plugin is plain JavaScript (no build step).

    git clone https://github.com/no-Lord/dsh-github-console.git
    cd dsh-github-console
    node --check client.js
    node --check lib/index.js

Install it into a DSH profile from the checkout:

    dsh plugin --profile desktop add link:.

Client changes hot-reload with a page refresh; host changes (lib/index.js) require a full DSH restart.

## Pull requests

- Keep one change per PR and explain the user-visible effect.
- Run `node --check` on both entry files and make sure the plugin still loads.
- Do not commit tokens, credentials, or machine-specific paths.
- UI text should support both Chinese and English (see the `EN` dictionary in client.js).

## Reporting issues

Include DSH version, plugin version, steps to reproduce, and any relevant host log lines. Redact tokens.
