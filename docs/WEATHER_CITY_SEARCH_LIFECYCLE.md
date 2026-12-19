# Weather city search lifecycle and race-condition postmortem

> **Historical baseline:** This postmortem records the defect and fix completed during v4.0.0 preparation. v4.0.0 was published on 2026-12-18; current development is v4.1.0.

**Status:** Fixed; deterministic unit regression added; user confirmed the corrected extension works.  
**Implementation:** `js/weather/weather-widget.js`  
**Integration:** `js/widget-settings-registry.js`, `newtab.js`  
**Regression test:** `tests/weather.test.js` — `Weather city search remains active when settings preview reapplies widget settings`  
**Related change:** PR #45, branch `fix/weather-city-search-preview-race`

## 1. Executive summary

The Weather settings city search could remain indefinitely in its loading state even though the geocoding API was reachable and returned valid city records. The result list remained empty and the Search button remained disabled.

The defect was an asynchronous lifecycle ownership error, not a geocoding endpoint failure or CSS visibility problem.

A pending city search was invalidated by an unrelated settings-preview operation. The old implementation of `WeatherWidget.applySettings()` incremented the generation counter used by city search, even though settings preview did not submit a new query or close/reopen the Weather settings view. When the valid response arrived, the search correctly rejected it as stale. Its `finally` block used the same stale-generation guard, so it also skipped re-enabling the Search button.

The fix removes the search-generation mutation from `applySettings()`. Applying widget settings must not cancel a city lookup unless the operation explicitly changes the search lifecycle. Query edits and opening/reopening the Weather settings view remain meaningful invalidation boundaries.

No document can guarantee that all future bugs are impossible. The enforceable prevention strategy is to preserve the invariants and regression coverage below.

## 2. Symptoms and diagnostic evidence

Observed symptoms:
- Status remained **«در حال جستجوی شهرها…»**.
- Search button remained disabled.
- Results container existed and was visible, but had no result children.
- Direct invocation of `WeatherApi.searchLocations(query)` could return valid records.
- Waiting longer did not recover the interface.

The investigation separated the layers:
- Direct `WeatherApi.searchLocations("رشت")` returned eight records in the affected browser session. This showed that the API function could complete; it did not prove the UI orchestration was correct.
- The Search button's click event was observed, so the user event reached the button.
- The results container existed and computed `display`/`visibility` were `grid`/`visible`.
- The container had zero children. Result buttons had not been appended; this was not evidence that existing buttons were hidden.
- The request timeout implementation in `WeatherApi.requestJson` was present. That timeout change did not address this separate post-response lifecycle race.
- The result-list CSS was not responsible. CSS cannot make a skipped JavaScript rendering branch execute.

A successful API call does not prove that the UI consumed the response. The full path includes request completion, stale-response validation, DOM rendering, and loading-state cleanup.

## 3. Root cause

### 3.1 Two independent lifecycles were coupled

The widget has two separate state domains:

1. **City-search lifecycle:** query submitted, request pending, response accepted/rejected, results rendered, loading state cleared.
2. **Settings lifecycle:** draft changed, normalized settings previewed, saved, or restored.

The `searchSequence` generation token exists to reject obsolete city-search responses. It should advance only when a search becomes obsolete or its owning settings view is replaced.

Before the fix, `applySettings(next)` also incremented `searchSequence`. Every settings application therefore acted like a new search lifecycle even when effective Weather settings were unchanged and the same query was still pending.

### 3.2 Actual call chain

The Global Settings preview path is:

1. User changes a control in Global Settings.
2. `newtab.js` invokes `applySettingsPreview()`.
3. `applySettingsPreview()` normalizes the draft and calls `applyWidgetSettings(settingsDraft)`.
4. `applyWidgetSettings()` delegates to `WidgetSettingsRegistry.applySettings()`.
5. The registry invokes the Weather definition's `applySettings` callback.
6. That callback calls `WeatherWidget.applySettings(weatherSettings)`.

This path previews widget settings. It is not a city-search cancellation operation.

### 3.3 Exact failure sequence

1. User submits a city query. The search function increments `searchSequence` and captures the value in local `id`.
2. Search is disabled and the loading message is displayed.
3. `WeatherApi.searchLocations(query)` is pending.
4. A Global Settings preview reapplies Weather settings before the request resolves.
5. The old `WeatherWidget.applySettings()` increments `searchSequence`, although no new query was submitted and no search-view transition occurred.
6. The API resolves with valid city records.
7. The search compares captured `id` with current `searchSequence`. They differ, so it returns before appending result buttons.
8. The `finally` block checks the same generation. It is stale, so it skips re-enabling Search.
9. No remaining operation owns cleanup for that request's loading UI. The interface appears stuck.

The stale-response guard was necessary and correct. The defect was incrementing its generation from an operation that did not own the search lifecycle.

## 4. Corrective change

In `js/weather/weather-widget.js`, `applySettings(next)` no longer increments `searchSequence`.

The method continues to normalize/apply Weather settings, update the selected location and widget visibility, detect forecast-relevant changes, and refresh forecast data when the effective forecast key changes. It no longer invalidates a city search merely because settings were reapplied.

The fix preserves invalidation at meaningful boundaries:
- a newer query supersedes the older query;
- editing the query makes a pending response for the old text obsolete;
- opening/reopening the Weather settings view invalidates work belonging to the previous view lifecycle.

Do not remove stale-response protection to work around this class of defect. Keep cancellation ownership precise.

## 5. Mandatory lifecycle invariants

All future Weather search changes must preserve these rules:

1. **Single ownership:** `searchSequence` represents city-search/view lifecycle only. Unrelated forecast refreshes, settings normalization, theme previews, and generic widget reapplication must not change it.
2. **Explicit invalidation:** Every increment must have a documented semantic reason: newer query, query edit that obsoletes a pending result, or Weather settings-view lifecycle transition.
3. **No hidden cancellation:** A settings-application function must not silently cancel a city search unless its contract explicitly includes closing/resetting the search UI.
4. **Stale-response safety:** A response from an obsolete query must never replace results for the current query.
5. **Loading-state ownership:** Every request entering a loading state needs terminal handling for success, empty results, failure, and supersession. The UI must not remain disabled because cleanup was coupled to an unrelated state token.
6. **Token discipline:** Independent asynchronous lifecycles must not share one generation counter. Use separate tokens or AbortControllers where appropriate.
7. **Preview idempotence:** Reapplying the same normalized settings must not disrupt unrelated pending user interactions.
8. **Evidence before CSS changes:** If the result container is empty, establish whether rendering ran and appended children before changing CSS.
9. **Evidence before network changes:** A permanent loading indicator does not prove a network hang. Determine whether the request resolved, rejected, timed out, or was discarded by a stale guard.
10. **Regression before refactor:** Any change to search invalidation, settings preview, widget lifecycle, or asynchronous cleanup must update or extend regression coverage before merge.

## 6. Regression test

The regression test in `tests/weather.test.js` controls timing deterministically:

1. Creates a Weather widget with a deferred city-search promise.
2. Opens Weather settings and starts a search for `Kassel`.
3. Verifies that the API lookup started.
4. While the lookup is pending, calls `applySettings()` with unchanged settings, simulating settings-preview reapplication.
5. Resolves the promise with a valid city record.
6. Asserts that one result is rendered.
7. Asserts that Search is enabled again.
8. Asserts that the status changes to the successful selection prompt.

With the old implementation, step 4 invalidated the pending request and the rendering assertion failed. With the fix, the request remains current and the test passes.

This test is deterministic. It does not depend on Open-Meteo availability, internet latency, real timers, or a particular external city database response. It proves this specific regression path, not every possible browser lifecycle combination.

## 7. Required regression matrix

When changing Weather city search, settings preview, or widget lifecycle, verify these scenarios. Existing tests may cover only a subset; add missing cases before claiming full coverage.

| Scenario | Required behavior |
| --- | --- |
| Valid query returns multiple cities | Render valid results; enable Search |
| Query returns no cities | Show empty-result message; enable Search |
| API rejects or times out | Show failure message; enable Search |
| User edits query while request is pending | Old response must not render |
| User submits a second query before the first resolves | Only the latest query may render |
| Settings preview reapplies unchanged Weather settings during search | Pending query remains valid; results render |
| Theme or unrelated widget setting changes during search | Pending query remains valid |
| Weather settings view is reopened | Old-view responses must not update the new view |
| Stale response arrives after a newer query | It must not overwrite current results |
| Search succeeds, returns empty, or fails | Search button must not remain disabled |
| Results are rendered repeatedly | Old result nodes are cleared; stale nodes are not retained |

## 8. Mandatory code-review checklist

Before approving changes touching `searchSequence`, `search()`, `openSettings()`, `applySettings()`, `applySettingsPreview()`, or `applyWidgetSettings()`:

- [ ] Search all reads and writes of `searchSequence`; explain every increment.
- [ ] Confirm only search/view lifecycle events invalidate a search.
- [ ] Confirm settings preview can run during a pending search without cancelling it.
- [ ] Confirm newer queries still supersede older responses.
- [ ] Confirm query edits prevent old responses from populating the current list.
- [ ] Confirm success, empty, error, and stale paths leave controls coherent.
- [ ] Run `npm test`.
- [ ] Run `npm run test:browser`.
- [ ] Run `npm run test:release` or `npm run test:all`.
- [ ] Inspect CI for the exact commit under review; do not infer success from the existence of a test.
- [ ] If DOM integration or view lifecycle changed, verify behavior in the actual Chrome extension separately.

## 9. Diagnostic procedure if the symptom returns

1. Inspect status text, Search disabled state, query value, and result-container child count.
2. Call `WeatherApi.searchLocations(query)` directly to distinguish API behavior from UI orchestration.
3. Confirm the click handler is attached and receives the event.
4. Confirm the result container exists and is visible.
5. Inspect all writes to `searchSequence`; identify any increment between request start and response completion.
6. Determine whether the response resolved, rejected, timed out, or was discarded by the stale-response guard.
7. Inspect the cleanup path responsible for re-enabling Search.
8. Reproduce the timing deterministically with a deferred promise in a unit test before changing implementation.

Do not start by changing CSS, increasing timeouts, or replacing the geocoding API unless evidence identifies those layers as faulty.

## 10. Evidence, limits, and history

The code-level causal path is protected by a deterministic unit regression test. The user subsequently confirmed that the corrected extension behavior works.

Automated tests cannot guarantee that no future defect will occur. They establish that the reproduced race is guarded. Browser-specific behavior, external service availability, and untested lifecycle combinations still need separate verification.

The prevention strategy is layered: precise lifecycle ownership, deterministic race tests, review rules for generation-token changes, and real-browser verification for UI integration.

- **PR #45:** removed the unrelated search-generation increment from `WeatherWidget.applySettings()`, added the deterministic regression test, and recorded the fix in the root changelog.
