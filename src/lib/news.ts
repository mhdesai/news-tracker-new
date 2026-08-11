import Parser from "rss-parser";

const parser = new Parser({
  timeout: 15000,
  headers: { "User-Agent": "Mozilla/5.0 (compatible; CompanyNewsTracker/1.0)" },
});

export type FetchedArticle = {
  title: string;
  link: string;
  source: string | null;
  publishedAt: Date | null;
};

/**
 * Pulls recent news for a company via Google News RSS. Free, no API key.
 * `query` should be the company name (optionally with extra keywords the
 * user adds to disambiguate, e.g. "Acme Corp -acme paint").
 */
export async function fetchNewsForCompany(
  query: string
): Promise<FetchedArticle[]> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(
    query
  )}&hl=en-US&gl=US&ceid=US:en`;

  const feed = await parser.parseURL(url);

  return (feed.items || []).map((item) => {
    // Google News titles are usually "Headline - Source". Split it out
    // so we can show the source separately in the UI/email.
    let title = item.title || "Untitled";
    let source: string | null = null;
    const lastDash = title.lastIndexOf(" - ");
    if (lastDash !== -1) {
      source = title.slice(lastDash + 3).trim();
      title = title.slice(0, lastDash).trim();
    }

    return {
      title,
      link: item.link || "",
      source,
      publishedAt: item.pubDate ? new Date(item.pubDate) : null,
    };
  }).filter((a) => a.link);
}
