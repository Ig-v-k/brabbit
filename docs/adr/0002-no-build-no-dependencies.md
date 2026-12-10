# 0002. No build step, no runtime dependencies

- Status: Accepted
- Date: 2026-12-10 (records the practice since 2024)

## Context

brabbit is a static fan site. It must open from the file system or any static host, and stay maintainable for years
without dependency upgrades.

## Decision

Plain HTML, CSS and JavaScript loaded with `<script defer>`. No bundler, transpiler or framework. Node (18+) is used
only for tests and tools, with built-in modules (`node:test`, `node:fs`). `package.json` has no `dependencies` and
no `devDependencies`.

## Consequences

- Browser modules share one global scope: each file exposes one namespace object and is also `module.exports`'d
  for Node (see ADR-0004).
- Load order in `index.html` must follow the dependency layers.
- Charts and widgets are written by hand (inline SVG) instead of libraries.

## Alternatives

ES modules with `import`: do not work from `file://` in all browsers. A bundler: adds a build step and dependencies
for no user-visible gain.
