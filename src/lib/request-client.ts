type GeoResult = {
  country: string | null;
  city: string | null;
};

const geoCache = new Map<string, GeoResult>();
const GEO_CACHE_TTL_MS = 60 * 60 * 1000;
const geoCacheTimestamps = new Map<string, number>();

function isPrivateIp(ip: string) {
  if (ip === "unknown" || ip === "local" || ip === "::1" || ip === "127.0.0.1") {
    return true;
  }

  if (ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("172.")) {
    return true;
  }

  if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80")) {
    return true;
  }

  return false;
}

export function getClientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return "unknown";
}

export async function resolveClientGeo(ip: string): Promise<GeoResult> {
  if (isPrivateIp(ip)) {
    return { country: null, city: null };
  }

  const cachedAt = geoCacheTimestamps.get(ip);
  const cached = geoCache.get(ip);
  if (cached && cachedAt && Date.now() - cachedAt < GEO_CACHE_TTL_MS) {
    return cached;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    const response = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });

    clearTimeout(timeout);

    if (!response.ok) {
      return { country: null, city: null };
    }

    const data = (await response.json()) as {
      country_code?: string;
      country_name?: string;
      city?: string;
      error?: boolean;
    };

    if (data.error) {
      return { country: null, city: null };
    }

    const result: GeoResult = {
      country: data.country_code ?? data.country_name ?? null,
      city: data.city ?? null,
    };

    geoCache.set(ip, result);
    geoCacheTimestamps.set(ip, Date.now());
    return result;
  } catch {
    return { country: null, city: null };
  }
}
