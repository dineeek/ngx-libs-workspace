# Changelog

All notable changes to `ngx-session-timeout` are documented here. This project
adheres to [Semantic Versioning](https://semver.org/). Entries are generated
automatically by [release-please](https://github.com/googleapis/release-please)
from [Conventional Commits](https://www.conventionalcommits.org/).

## [1.1.0](https://github.com/dineeek/ngx-libs-workspace/compare/ngx-session-timeout@1.0.0...ngx-session-timeout@1.1.0) (2026-12-23)


### Features

* **ngx-session-timeout:** add session timeout library ([b70a206](https://github.com/dineeek/ngx-libs-workspace/commit/b70a206d61484743c480c4cd067c27c18ed57afc))

## 1.0.0 (2026-12-22)

### Features

- idle detection and session timeout with signals and a warning countdown
- one session for all tabs, also after a reload and after sleep
- keepalive callback, maximum session length and several independent timers
