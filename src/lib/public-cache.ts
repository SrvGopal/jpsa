import { unstable_cache } from "next/cache";

export const PUBLIC_CONTENT_REVALIDATE = 21_600;

export function cachePublications<Args extends unknown[], Result>(
  key: string,
  load: (...args: Args) => Promise<Result>
) {
  return unstable_cache(load, [key], {
    revalidate: PUBLIC_CONTENT_REVALIDATE,
    tags: ["public-publications"],
  });
}
