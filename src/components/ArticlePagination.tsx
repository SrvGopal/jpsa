import Link from "next/link";

export default function ArticlePagination({ path, query, page, lastPage }: {
  path: "/articles" | "/search";
  query: string;
  page: number;
  lastPage: number;
}) {
  if (lastPage <= 1) return null;

  function pageHref(target: number) {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (target > 1) params.set("page", String(target));
    return params.size ? `${path}?${params}` : path;
  }

  return (
    <nav className="archive-years" aria-label="Article pagination">
      {page > 1 && <Link href={pageHref(page - 1)} prefetch={false}>← Previous</Link>}
      <span>Page {page} of {lastPage}</span>
      {page < lastPage && <Link href={pageHref(page + 1)} prefetch={false}>Next →</Link>}
    </nav>
  );
}
