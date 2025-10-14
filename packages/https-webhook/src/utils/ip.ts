const LOOPBACK_V6 = "::1";
const ULA_V6_PREFIX = /^(?:fc|fd)/i;
const LINK_LOCAL_V6_PREFIX = /^fe80:/i;
const BRACKETED_WITH_PORT = /^\[(.+?)\]:(\d+)$/;
const BRACKETED = /^\[(.+)\]$/;
const IPV4_WITH_PORT = /^(\d+\.\d+\.\d+\.\d+):(\d+)$/;
const IPV4_MAPPED_V6 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i;

const PRIVATE_IPV4_RANGES: Array<[number, number]> = [
  [ipToNumber("10.0.0.0"), ipToNumber("10.255.255.255")],
  [ipToNumber("172.16.0.0"), ipToNumber("172.31.255.255")],
  [ipToNumber("192.168.0.0"), ipToNumber("192.168.255.255")],
  [ipToNumber("127.0.0.0"), ipToNumber("127.255.255.255")],
  [ipToNumber("169.254.0.0"), ipToNumber("169.254.255.255")],
  [ipToNumber("100.64.0.0"), ipToNumber("100.127.255.255")],
  [ipToNumber("0.0.0.0"), ipToNumber("0.255.255.255")],
];

function ipToNumber(ip: string): number {
  return ip.split(".").reduce((acc, octet) => (acc << 8) + Number(octet), 0);
}

function normalizeIpv4MappedAddress(value: string): string {
  if (value.toLowerCase().startsWith("::ffff:")) {
    const mapped = value.slice(7);
    if (/^\d+\.\d+\.\d+\.\d+$/.test(mapped)) {
      return mapped;
    }
  }
  return value;
}

export function normalizeIpLiteral(ip: string): string {
  let value = ip.trim();
  if (!value) {
    return value;
  }

  const bracketedWithPort = BRACKETED_WITH_PORT.exec(value);
  if (bracketedWithPort) {
    const captured = bracketedWithPort[1];
    if (captured) {
      value = captured;
    }
  } else {
    const bracketed = BRACKETED.exec(value);
    if (bracketed) {
      const captured = bracketed[1];
      if (captured) {
        value = captured;
      }
    } else {
      const ipv4WithPort = IPV4_WITH_PORT.exec(value);
      if (ipv4WithPort) {
        const captured = ipv4WithPort[1];
        if (captured) {
          value = captured;
        }
      } else {
        const ipv4Mapped = IPV4_MAPPED_V6.exec(value);
        if (ipv4Mapped) {
          const captured = ipv4Mapped[1];
          if (captured) {
            value = captured;
          }
        }
      }
    }
  }

  value = normalizeIpv4MappedAddress(value);

  return value.toLowerCase();
}

function isIpv4Literal(ip: string): boolean {
  return /^\d+\.\d+\.\d+\.\d+$/.test(ip);
}

export function isPrivateIpv4(ip: string): boolean {
  if (!isIpv4Literal(ip)) {
    return false;
  }
  const value = ipToNumber(ip);
  return PRIVATE_IPV4_RANGES.some(
    ([start, end]) => value >= start && value <= end,
  );
}

export function isLoopbackIpv4(ip: string): boolean {
  return /^127\./.test(ip);
}

export function isLinkLocalIpv4(ip: string): boolean {
  return /^169\.254\./.test(ip);
}

export function isLoopbackIpv6(ip: string): boolean {
  return ip === LOOPBACK_V6;
}

export function isUniqueLocalIpv6(ip: string): boolean {
  const compact = ip.replace(/:/g, "");
  return ULA_V6_PREFIX.test(compact);
}

export function isLinkLocalIpv6(ip: string): boolean {
  return LINK_LOCAL_V6_PREFIX.test(ip);
}

export function isRestrictedIp(ip: string): boolean {
  const normalized = normalizeIpLiteral(ip);
  if (!normalized) {
    return false;
  }

  if (normalized === "0.0.0.0") {
    return true;
  }

  if (
    isPrivateIpv4(normalized) ||
    isLoopbackIpv4(normalized) ||
    isLinkLocalIpv4(normalized)
  ) {
    return true;
  }

  if (
    isLoopbackIpv6(normalized) ||
    isUniqueLocalIpv6(normalized) ||
    isLinkLocalIpv6(normalized)
  ) {
    return true;
  }

  return false;
}

export function isIpAllowed(ip: string, allowlist: string[]): boolean {
  const normalizedIp = normalizeIpLiteral(ip);
  const normalizedAllow = allowlist
    .map((entry) => normalizeIpLiteral(entry))
    .filter((entry) => entry.length > 0);

  if (normalizedAllow.length === 0) {
    return !isRestrictedIp(normalizedIp);
  }

  return normalizedAllow.includes(normalizedIp);
}
