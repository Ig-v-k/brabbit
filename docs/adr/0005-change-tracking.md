# 0005. Change tracking: Conventional Commits, Keep a Changelog, SemVer

- Status: Accepted
- Date: 2026-12-10

## Context

History so far is free-form commit titles and an ad-hoc page version (`1.64` … `1.81`, `2.0`). For a statistics
project, readers need to know when and why numbers changed.

## Decision

- Commits follow Conventional Commits (`type(scope): summary`), enforced by `.githooks/commit-msg` and CI.
- `CHANGELOG.md` follows Keep a Changelog with an extra `Data` section for tracks; every user-visible change adds a
  line under `[Unreleased]`.
- Versions follow SemVer adapted to a statistics site: **major** = methodology change that makes numbers incomparable,
  **minor** = new metric, view or feature, **patch** = fixes, data additions and corrections.
- Metric methodology has its own log in `docs/METRICS.md`.
- Releases are git tags `vX.Y.Z` with notes copied from CHANGELOG.

## Consequences

Each change carries its reason in three places of different granularity: commit (what), CHANGELOG (what readers
notice), ADR / METRICS log (why). Checks keep the format machine-readable.

## Alternatives

GitHub issues as the only record: not in the repository, invisible to offline agents. Generated changelog from
commits only: mixes internal and reader-facing changes.
