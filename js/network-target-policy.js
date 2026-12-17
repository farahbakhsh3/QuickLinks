const NetworkTargetPolicy = {
  MAX_URL_LENGTH: 2048,
  isPrivateIPv4(host) {
    const parts = host.split(".");
    if (parts.length !== 4 || parts.some((part) => !/^\d+$/.test(part))) return false;
    const octets = parts.map(Number);
    if (octets.some((part) => part < 0 || part > 255)) return false;
    const [a, b, c] = octets;
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0 && c === 0) ||
      (a === 192 && b === 0 && c === 2) ||
      (a === 192 && b === 88 && c === 99) ||
      (a === 198 && (b === 18 || b === 19)) ||
      (a === 198 && b === 51 && c === 100) ||
      (a === 203 && b === 0 && c === 113) ||
      a >= 224
    );
  },
  isPublicIPv6(host) {
    const first = host.split(":")[0];
    const prefix = first ? Number.parseInt(first, 16) : 0;
    // Only global-unicast 2000::/3 is eligible for remote metadata requests.
    return (
      Number.isFinite(prefix) &&
      (prefix & 0xe000) === 0x2000 &&
      !host.startsWith("2001:db8:") &&
      !host.startsWith("2001:0:") &&
      !host.startsWith("2002:")
    );
  },
  isSafeRemoteUrl(value) {
    if (typeof value !== "string" || !value || value.length > this.MAX_URL_LENGTH)
      return false;
    let parsed;
    try {
      parsed = new URL(value);
    } catch {
      return false;
    }
    if (
      !["http:", "https:"].includes(parsed.protocol) ||
      !parsed.hostname ||
      parsed.username ||
      parsed.password
    )
      return false;

    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
    if (
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host.endsWith(".lan") ||
      host.endsWith(".home") ||
      host.endsWith(".corp") ||
      host.endsWith(".intranet") ||
      host.endsWith(".private") ||
      host.endsWith(".localdomain") ||
      host === "home.arpa" ||
      host.endsWith(".home.arpa") ||
      host.endsWith(".onion") ||
      host.endsWith(".test") ||
      host.endsWith(".example") ||
      host.endsWith(".invalid")
    )
      return false;

    if (host.includes(":")) return this.isPublicIPv6(host);
    if (/^\d+(?:\.\d+){3}$/.test(host)) return !this.isPrivateIPv4(host);
    return host.includes(".");
  },
};
