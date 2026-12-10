# 0001. Record architecture decisions

- Status: Accepted
- Date: 2026-12-10

## Context

The project is worked on by the maintainer and by AI agents in short sessions. Reasons behind structure and rules get
lost between sessions, and agents re-open settled questions.

## Decision

Every decision that is hard to reverse or shapes many files is recorded as an ADR in `docs/adr/`, from
`0000-template.md`, and listed in `docs/adr/README.md`. Accepted ADRs are not edited except for their status.

## Consequences

Agents read ADRs before structural changes (AGENTS.md points here). A short ADR is required before adding a layer,
a dependency, a build step or a new data format.

## Alternatives

Decisions in commit messages only: not discoverable. A wiki: lives outside the repository and drifts from the code.
