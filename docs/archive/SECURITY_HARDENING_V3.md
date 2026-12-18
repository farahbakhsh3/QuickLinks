# Version 3.0 Security Hardening

This document records the first security-hardening workstream for QuickLinks. Changes were developed on `release/3.0-infrastructure-stability-security` and integrated into `main` through PR #24. The workstream is complete; its documented manual verification boundaries remain applicable.

## Completed in this workstream

### Shortcut URL validation

- Accept only absolute `http:` and `https:` URLs.
- Reject URLs with embedded usernames or passwords in both shortcut creation and backup restore.
- Apply the same validation at the site-title network boundary, so direct calls cannot bypass URL checks.
- Reject empty hostnames, malformed URLs, and values longer than 2,048 characters.
- Preserve the existing convenience behavior that adds `https://` to bare website addresses.
- Keep local and private-network HTTP(S) addresses valid. QuickLinks is a user-managed bookmark dashboard; blocking private hosts would break legitimate intranet and local-service shortcuts. This validation is not intended to be a network egress or SSRF boundary.

### Calendar network responses

- Apply a 1 MiB maximum to the actual streamed response body, not only the optional `Content-Length` header.
- Cancel the stream as soon as the byte limit is exceeded.
- Apply a 10-second request timeout that covers both connection and body reading.
- Parse JSON only after the bounded body has been read.
- Keep the existing cache and bundled-data fallback behavior.

### Backup imports

- Check the browser-provided `File.size` before calling `file.text()`.
- Reject files larger than 25 MiB before allocating the full text representation.
- Retain a post-read length guard as a defensive check.

### Dynamic HTML sinks

The current `innerHTML` call sites in `newtab.js` were reviewed. Interpolated group IDs, group names, link titles, group labels, and option values are passed through the local `escapeHtml()` function. Other assignments are fixed, application-owned markup. No direct unescaped interpolation of website-provided title or URL data was identified in the reviewed call sites.

This is a source review, not a browser-based XSS penetration test. New dynamic HTML must not interpolate untrusted values; prefer `textContent`, DOM node construction, and explicit attribute assignment.

## Host permission decision — Option A selected

The product owner selected Option A: retain broad `http://*/*` and `https://*/*` host permissions. This preserves automatic title and favicon retrieval for arbitrary user-entered domains without introducing per-site permission prompts. The manifest is intentionally unchanged. The broad access purpose and network behavior are disclosed in README under Permissions and privacy.

This decision does not authorize sending page content, cookies, or credentials to third-party services. Requests continue to omit credentials, and title extraction remains local to the extension.

## Automated validation

The existing implementation already enforces the 1 MiB streamed calendar response cap, the 10-second calendar request timeout, the 25 MiB backup pre-read cap, and escaped dynamic HTML interpolation. This workstream adds regression coverage for credentialed/malformed URLs at the title-fetch and backup-import boundaries, plus calendar stream overflow and timeout behavior.

The GitHub Actions result for the final commit is recorded in the pull request after CI completes. The suite is Node-based. It does not replace manual verification in Chrome, including title retrieval, favicon retrieval, calendar fallback, and backup import behavior.


## Integration and verification status

PR #24 was merged into `main` as part of the ordered 3.x integration. The current `main` workflow run [#49872142841](https://github.com/farahbakhsh3/QuickLinks/actions/runs/49872142841) completed successfully, including unit, browser, and release-integrity jobs. Automated tests do not replace manual review of real external-site metadata retrieval or a security penetration test.
