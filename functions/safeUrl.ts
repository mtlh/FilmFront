import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

const ALLOWED_PORTS = new Set(["", "80", "443"]);

export class UnsafeUrlError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "UnsafeUrlError";
    }
}

const BLOCKED_HOSTNAMES = new Set([
    "localhost",
    "localhost.localdomain",
    "ip6-localhost",
    "ip6-loopback",
]);

const BLOCKED_SUFFIXES = [".localhost", ".local", ".localdomain", ".internal", ".intranet", ".home.arpa"];

/**
 * Address ranges that must never be reached from a user-supplied URL:
 * loopback, private, CGNAT, link-local (cloud metadata), documentation,
 * multicast, reserved, and IPv6 equivalents.
 */
const blockedAddresses = new BlockList();
blockedAddresses.addSubnet("0.0.0.0", 8, "ipv4");
blockedAddresses.addSubnet("10.0.0.0", 8, "ipv4");
blockedAddresses.addSubnet("100.64.0.0", 10, "ipv4");
blockedAddresses.addSubnet("127.0.0.0", 8, "ipv4");
blockedAddresses.addSubnet("169.254.0.0", 16, "ipv4");
blockedAddresses.addSubnet("172.16.0.0", 12, "ipv4");
blockedAddresses.addSubnet("192.0.0.0", 24, "ipv4");
blockedAddresses.addSubnet("192.0.2.0", 24, "ipv4");
blockedAddresses.addSubnet("192.88.99.0", 24, "ipv4");
blockedAddresses.addSubnet("192.168.0.0", 16, "ipv4");
blockedAddresses.addSubnet("198.18.0.0", 15, "ipv4");
blockedAddresses.addSubnet("198.51.100.0", 24, "ipv4");
blockedAddresses.addSubnet("203.0.113.0", 24, "ipv4");
blockedAddresses.addSubnet("224.0.0.0", 4, "ipv4");
blockedAddresses.addSubnet("240.0.0.0", 4, "ipv4");
blockedAddresses.addSubnet("::", 128, "ipv6");
blockedAddresses.addSubnet("::", 96, "ipv6");
blockedAddresses.addSubnet("2001::", 32, "ipv6");
blockedAddresses.addSubnet("::1", 128, "ipv6");
blockedAddresses.addSubnet("64:ff9b::", 96, "ipv6");
blockedAddresses.addSubnet("100::", 64, "ipv6");
blockedAddresses.addSubnet("2001:db8::", 32, "ipv6");
blockedAddresses.addSubnet("2002::", 16, "ipv6");
blockedAddresses.addSubnet("fc00::", 7, "ipv6");
blockedAddresses.addSubnet("fe80::", 10, "ipv6");
blockedAddresses.addSubnet("ff00::", 8, "ipv6");

function isBlockedAddress(address: string): boolean {
    const family = isIP(address);
    if (family === 4) return blockedAddresses.check(address, "ipv4");
    if (family === 6) return blockedAddresses.check(address, "ipv6");

    return true;
}

/**
 * Validates a URL before it is fetched server-side.
 *
 * Blocks non-http(s) schemes, embedded credentials, non-standard ports,
 * local/internal hostnames and any hostname that resolves to a private,
 * loopback, link-local or otherwise reserved address. This prevents the link
 * preview endpoint from being used as an SSRF proxy (for example against
 * cloud metadata at 169.254.169.254 or services on localhost).
 *
 * The DNS check cannot fully rule out DNS rebinding between validation and
 * fetch, so callers should also bound redirects and use the returned URL as
 * the only fetch target.
 */
export async function assertSafeHttpUrl(value: string | URL): Promise<URL> {
    let url: URL;
    try {
        url = value instanceof URL ? value : new URL(value);
    } catch {
        throw new UnsafeUrlError("Invalid URL");
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new UnsafeUrlError("Unsupported protocol");
    }

    if (url.username || url.password) {
        throw new UnsafeUrlError("URL credentials are not allowed");
    }

    if (!ALLOWED_PORTS.has(url.port)) {
        throw new UnsafeUrlError("Unsupported port");
    }

    const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
    if (!hostname) {
        throw new UnsafeUrlError("Invalid hostname");
    }

    if (BLOCKED_HOSTNAMES.has(hostname) || BLOCKED_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) {
        throw new UnsafeUrlError("Blocked hostname");
    }

    if (isIP(hostname)) {
        if (isBlockedAddress(hostname)) {
            throw new UnsafeUrlError("Blocked address");
        }
        return url;
    }

    let addresses: { address: string }[];
    try {
        addresses = await lookup(hostname, { all: true, verbatim: true });
    } catch {
        throw new UnsafeUrlError("Hostname could not be resolved");
    }

    if (addresses.length === 0 || addresses.some((entry) => isBlockedAddress(entry.address))) {
        throw new UnsafeUrlError("Blocked address");
    }

    return url;
}
