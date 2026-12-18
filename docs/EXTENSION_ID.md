# Stable Chrome Extension ID

> **Documentation baseline:** QuickLinks 4.0.0 release candidate. This guide describes the current candidate source, not a published release.

The public key in the root `manifest.json`, introduced in QuickLinks 1.6.0, continues to derive the stable extension ID for the 4.0.0 release candidate.

- Expected ID: `hlemnomoachckgioealmjnlejpinebmb`
- Public key: stored in `manifest.json` (safe to publish).
- Private key: supplied separately as `quicklinks-extension-private-key.pem`; never commit it to Git or send it to other people.

## Developer Mode / unpacked installation

The public `key` property in `manifest.json` is what makes Chrome derive the same ID when loading the unpacked extension on different devices. The private key is not required just to load the unpacked directory.

On every device:

1. Use the same current QuickLinks source tree on every device.
2. Open `chrome://extensions` and enable Developer mode.
3. Load the directory containing `manifest.json`.
4. Verify the ID shown by Chrome is `hlemnomoachckgioealmjnlejpinebmb`.
5. Enable Chrome Sync, including extension sync, in the signed-in profile.

## Private-key handling and CRX packaging

The PEM private key is required when creating a signed CRX package and must remain the same for future packages that are intended to retain this identity. Store it in a password-protected vault or encrypted offline backup. Do not place it in the repository, a public release, an issue, or a pull request. The repository ignores `*.pem` files as an additional safeguard.

## Migrating data from earlier installations

Changing to this stable ID creates a new extension identity relative to earlier unpacked installations whose IDs differed. Chrome does not merge their old storage namespaces automatically. Before removing old installations, export a QuickLinks JSON backup from each one. Import the chosen backup into the fixed-ID installation. Since importing replaces the current dashboard data, reconcile separate backups before importing if both devices contain unique links.

The fixed ID enables future sync between installations; it does not bypass Chrome Sync settings, network availability, or `chrome.storage.sync` quotas. Icon image blobs stored in IndexedDB remain device-local, as documented in the README.
