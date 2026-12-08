import { useEffect, useState } from "react";
import api from "../api/axios";

/**
 * Which pages are turned off for the logged-in user's organization
 * (decided by the super admin). Fetched once and shared; refreshed every 2 minutes.
 */
let cache: { paths: string[]; at: number } | null = null;
let inflight: Promise<string[]> | null = null;
const TTL = 120_000;

const load = (): Promise<string[]> => {
  if (cache && Date.now() - cache.at < TTL) return Promise.resolve(cache.paths);
  if (!inflight) {
    inflight = api
      .get<{ blockedUiPaths: string[] }>("/me/access")
      .then((r) => {
        cache = { paths: r.data.blockedUiPaths ?? [], at: Date.now() };
        return cache.paths;
      })
      .catch(() => cache?.paths ?? [])
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
};

export const isPathBlocked = (path: string, blocked: string[]) =>
  blocked.some((b) => b && (path === b || path.startsWith(b.endsWith("/") ? b : `${b}/`)));

export function useFeatureAccess() {
  const [blocked, setBlocked] = useState<string[]>(cache?.paths ?? []);

  useEffect(() => {
    let alive = true;
    void load().then((paths) => {
      if (alive) setBlocked(paths);
    });
    return () => {
      alive = false;
    };
  }, []);

  return { blocked, isBlocked: (path: string) => isPathBlocked(path, blocked) };
}
