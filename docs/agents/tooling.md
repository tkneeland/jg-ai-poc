<!-- atlas-v3:tooling:start -->
# Repository tooling and plugin capabilities

This document is the authoritative registry of repository capability status and
usage constraints. A listed capability is not blanket permission and never
overrides repository policy, approvals, or guardrails.

Read this guide before work that depends on a cloud provider, infrastructure
tool, language server, browser driver, source host, tracker, or current
third-party library documentation.

| Plugin | Status | Why it applies | Use when | Prerequisites | Install or state |
|---|---|---|---|---|---|
| `github` | installed | The repository remote is hosted on GitHub. | Repository, pull-request, issue, and review operations on the source host. | none | active |

`installed` means setup verified the plugin is enabled and any named binary is
available. `recommended` means the repository signals match but installation
still needs human approval. `declined` and `unavailable` are explicit outcomes,
not permission to pretend the capability exists.

Use Context7 when it is installed and a plan or implementation relies on
version-specific external library or framework behavior. Otherwise consult the
primary official documentation and record the source and version used.

Use language-server plugins during code navigation and editing; they supplement
rather than replace the repository's lint, typecheck, and test commands. Use
browser plugins only when a UI or browser run surface exists. Provider, source-
host, tracker, and browser plugins never override Atlas guardrails, repository
permissions, approval policy, or human-only actions.

## Pull-request creation path

Setup checked each repository's pull-request creation path when it ran. A
sign-in can lapse after setup, so `atlas-implement` runs the same check again
before its first worker dispatch.

| Repository | Path | Check | When setup ran | Fix |
|---|---|---|---|---|
| `jg-ai-poc` | `gh` | `gh auth status` | authenticated | — |

`authenticated` means the check passed. `available` means the tool is installed
but setup cannot check its sign-in. `unauthenticated` and `unavailable` are
unresolved human prerequisites: run the fix, then run the check again. `manual`
means the repository has no pull-request route, so its check is not applicable:
Atlas opens no pull request there and a person integrates the branch.
<!-- atlas-v3:tooling:end -->
