---
name: perf-bottleneck
description: Detect and fix performance bottlenecks in code, focusing on data structures, caching opportunities, and slow database queries; use whenever speed or scalability is a concern or profiling is requested.
---

# Performance Bottleneck Playbook

Use this whenever a task mentions slowness, scaling, latency, high CPU/memory, or database timeouts.

## Fast triage
- map the hotspot: grab the slow endpoint/function and its inputs/outputs; note SLA/latency budget.
- check complexity: look for O(n^2) loops, repeated sorting, or per-item network/db calls; switch to sets/maps, batch ops, or precomputed indexes.
- caching pass: identify pure/mostly pure computations and expensive lookups; propose in-memory TTL cache, CDN, or DB/materialized views; define cache keys + invalidation rules.
- db sanity: ensure queries use indexes, avoid SELECT *, drop N+1 patterns via joins/includes, paginate results, and move filters to the DB not the app.
- data shaping: cut payload size (select fields), avoid big JSON builds inside loops, stream large responses/files.

## Deeper investigation
- profiling: suggest lightweight profiling (flamegraph, per-endpoint timing, db EXPLAIN/ANALYZE); capture before/after numbers to prove improvement.
- memory: watch unbounded arrays/maps, large object copies; switch to iterators/streams; reuse buffers.
- concurrency: verify locks and long critical sections; consider worker queues or rate limits instead of synchronous fan-out.

## Safe fixes checklist
- keep behavior identical; add tests or log guards around new caches.
- document new cache TTL, scope, and invalidation triggers next to the code.
- for DB tweaks, note required migrations/indexes and rollout order.
- measure again and report delta; if no win, revert the change.

## If blocked
- ask for sample inputs, p95 latency, and a minimal repro route.
- if missing observability, add cheap timing logs first, then revisit optimization.
