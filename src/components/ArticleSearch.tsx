
import ArticleCard from "@/components/ArticleCard";
import ArticlePagination from "@/components/ArticlePagination";

type Item = {
  slug: string;
  type: string;
  title: string;
  authors: string[];
  volume: number;
  issue: number;
  year: number;
  published: string;
};

export default function ArticleSearch({ items, query, total, page, lastPage }: {
  items: Item[];
  query: string;
  total: number;
  page: number;
  lastPage: number;
}) {
  return (
    <>
      <form action="/search" method="GET" role="search" className="search-box">
        <label htmlFor="article-search">
          Search by title, author or keyword
        </label>

        <div className="archive-search__row">
          <input
            id="article-search"
            type="search"
            name="q"
            defaultValue={query}
            placeholder="e.g. condensed matter, author name…"
          />
          <button type="submit">Search</button>
        </div>
      </form>

      {query && (
        <p className="results-count">
          {total} article{total === 1 ? "" : "s"} found
        </p>
      )}

      <div className="article-list">
        {items.map((article) => (
          <ArticleCard key={article.slug} article={article} />
        ))}
      </div>

      {query && items.length === 0 && (
        <div className="empty-state">
          <h3>No matching articles</h3>
          <p>
            Try another title, author or keyword. Published records will
            appear here once added by the editorial team.
          </p>
        </div>
      )}
      <ArticlePagination path="/search" query={query} page={page} lastPage={lastPage} />
    </>
  );
}
