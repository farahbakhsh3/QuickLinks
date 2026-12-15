# Version 3.0 Security Hardening

This document records the first security-hardening workstream for QuickLinks. Changes are developed on `release/3.0-infrastructure-stability-security`; the default `main` branch is not modified.

## Completed in this workstream

### Shortcut URL validation

- Accept only absolute `http:` and `https:` URLs.
- Reject URLs with embedded usernames or passwords.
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

## Permission decision still required

The manifest currently declares broad HTTP/HTTPS host access. This supports automatic title retrieval and favicon discovery for arbitrary user-entered domains. Replacing it with `optional_host_permissions` is not a manifest-only change: it requires a permission-request flow integrated with a direct user gesture, clear denial handling, and a fallback path that still permits manually entered titles and default icons.

The product owner must choose between:

1. Preserve seamless automatic metadata retrieval and retain broad HTTP/HTTPS host access, with its purpose clearly disclosed.
2. Adopt optional per-site access and accept a permission prompt when metadata retrieval is requested for a new domain.

Until this choice is confirmed, the manifest and current host-access behavior remain unchanged.

## Automated validation

The GitHub Actions test workflow passed on the current branch head:

- 104 tests passed.
- 0 tests failed.

The suite is Node-based. It does not replace manual verification in Chrome, including permission prompts, title retrieval, favicon retrieval, calendar fallback, and backup import behavior.
