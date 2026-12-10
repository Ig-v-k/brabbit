# 0004. Modular pure core with inward dependencies

- Status: Accepted
- Date: 2026-12-10

## Context

`utils.js` mixes word lists, tokenization, metrics, aggregation and UI helpers; `main.js` mixes formatting, statistics
calls and DOM writes. Metrics re-tokenize the same text several times. Changing one concern risks the others, and
accuracy work (the project's goal) needs each step to be testable on its own.

## Decision

Layers lexicon → tokenizer → metrics → stats, plus UI and tools on top, with dependencies pointing only downwards
(see [ARCHITECTURE.md](../ARCHITECTURE.md)). Each file exposes one namespace object; each function solves one task and
takes and returns plain values. Metric functions take a word array. The migration is incremental and
behaviour-preserving, guarded by a snapshot test of all current numbers (ROADMAP phase 1).

## Consequences

More files and an explicit load order; in exchange every metric is reusable for any selection and testable in
isolation, and tokenization runs once per selection.

## Alternatives

Keep one utility file: cheapest now, but couples every accuracy change to unrelated code.
