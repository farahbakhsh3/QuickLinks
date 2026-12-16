# QuickLinks 3.3 — Performance and Resource Optimization

## Scope

This step adds a repeatable browser benchmark before changing application rendering or storage behavior. Performance changes must be evidence-driven; no speculative caching, virtualization, or broad rendering rewrite is included.

## Benchmark

`tests/browser/performance.benchmark.test.js` launches Chromium and measures rendering of 500, 1,000, and 2,000 shortcut cards.

The benchmark replaces icon retrieval with a deterministic one-pixel data URL and disables icon network retrieval. This isolates dashboard DOM/rendering cost from remote favicon latency and avoids creating thousands of external requests. It records elapsed rendering time and DOM node count, and verifies that every requested card is rendered.

CI prints a `QUICKLINKS_PERFORMANCE_BASELINE` JSON record. Compare results only on equivalent GitHub-hosted runner images and browser versions.

## Resource review

- Rendering is measured at three representative data sizes.
- Remote favicon traffic is excluded from the rendering measurement and remains covered by separate functional checks.
- No hard timing threshold is set until stable CI baselines exist. A threshold chosen without repeated measurements would create flaky CI and false confidence.
- Chrome DevTools heap snapshots, long-task analysis, and event-listener leak inspection still require a headed interactive Chrome session and are not claimed as completed by this automated benchmark.

## Acceptance criteria

- The benchmark runs in the Chromium integration job.
- All three data sizes render the exact expected number of shortcut cards.
- Measurements are emitted in machine-readable form.
- No product runtime behavior or storage schema is changed without benchmark evidence.


## Integration and CI status

PR #27 was merged after PR #26. Its final workflow [#49834414008](https://github.com/farahbakhsh3/QuickLinks/actions/runs/49834414008) passed the unit and browser jobs. The benchmark is an automated measurement baseline, not proof of acceptable performance on every device. The final `main` workflow [#49872142841](https://github.com/farahbakhsh3/QuickLinks/actions/runs/49872142841) also passed the browser job. DevTools heap, long-task, and event-listener profiling remain manual release gates.
