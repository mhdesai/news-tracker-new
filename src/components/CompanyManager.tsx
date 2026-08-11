"use client";

import { useMemo, useState } from "react";

type ArticleData = {
  id: string;
  title: string;
  link: string;
  source: string | null;
  publishedAt: Date | string | null;
  createdAt: Date | string;
};

type CompanyData = {
  id: string;
  name: string;
  query: string;
  articles: ArticleData[];
};

export default function CompanyManager({
  initialCompanies,
}: {
  initialCompanies: CompanyData[];
}) {
  const [companies, setCompanies] = useState<CompanyData[]>(initialCompanies);
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | "all">("all");

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setAdding(true);
    setError(null);
    try {
      const res = await fetch("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't add that company");
      setCompanies((prev) => {
        if (prev.some((c) => c.id === data.company.id)) return prev;
        return [...prev, { ...data.company, articles: [] }];
      });
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setAdding(false);
    }
  }

  async function handleRemove(id: string) {
    setCompanies((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) setActiveId("all");
    await fetch(`/api/companies/${id}`, { method: "DELETE" }).catch(() => {});
  }

  const feed = useMemo(() => {
    const visible = activeId === "all" ? companies : companies.filter((c) => c.id === activeId);
    const items = visible.flatMap((c) =>
      c.articles.map((a) => ({ ...a, companyName: c.name }))
    );
    items.sort((a, b) => {
      const da = new Date(a.publishedAt || a.createdAt).getTime();
      const db = new Date(b.publishedAt || b.createdAt).getTime();
      return db - da;
    });
    return items;
  }, [companies, activeId]);

  const groupedByDay = useMemo(() => {
    const groups = new Map<string, typeof feed>();
    for (const item of feed) {
      const d = new Date(item.publishedAt || item.createdAt);
      const key = d.toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(item);
    }
    return [...groups.entries()];
  }, [feed]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-10">
      <aside>
        <form onSubmit={handleAdd} className="space-y-2 mb-6">
          <label className="block font-mono text-[11px] tracking-wide text-muted uppercase">
            Add a company
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Acme Corp"
            className="w-full bg-panel border border-line rounded-md px-3 py-2 text-paper placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-signal"
          />
          <button
            type="submit"
            disabled={adding || !name.trim()}
            className="w-full bg-signal text-ink text-sm font-semibold rounded-md py-2 hover:brightness-110 transition disabled:opacity-50"
          >
            {adding ? "Adding…" : "Track company"}
          </button>
          {error && <p className="text-danger text-xs">{error}</p>}
        </form>

        <label className="block font-mono text-[11px] tracking-wide text-muted uppercase mb-2">
          Tracking ({companies.length})
        </label>
        <div className="space-y-1">
          <button
            onClick={() => setActiveId("all")}
            className={`w-full text-left px-3 py-2 rounded-md text-sm transition ${
              activeId === "all" ? "bg-panel text-paper" : "text-muted hover:text-paper"
            }`}
          >
            All companies
          </button>
          {companies.map((c) => (
            <div
              key={c.id}
              className={`group flex items-center justify-between px-3 py-2 rounded-md text-sm transition ${
                activeId === c.id ? "bg-panel text-paper" : "text-muted hover:text-paper"
              }`}
            >
              <button onClick={() => setActiveId(c.id)} className="text-left flex-1 truncate">
                {c.name}
              </button>
              <button
                onClick={() => handleRemove(c.id)}
                title="Stop tracking"
                className="opacity-0 group-hover:opacity-100 text-muted hover:text-danger transition ml-2 font-mono text-xs"
              >
                ✕
              </button>
            </div>
          ))}
          {companies.length === 0 && (
            <p className="text-muted text-sm px-3">Nothing tracked yet.</p>
          )}
        </div>
      </aside>

      <section>
        {groupedByDay.length === 0 ? (
          <div className="border border-dashed border-line rounded-md p-8 text-center">
            <p className="text-paper font-display font-semibold">No stories yet</p>
            <p className="text-muted text-sm mt-1">
              Add a company on the left — the next refresh will pull in headlines.
            </p>
          </div>
        ) : (
          groupedByDay.map(([day, items]) => (
            <div key={day} className="mb-8">
              <p className="font-mono text-[11px] tracking-wide text-muted uppercase border-b border-line pb-2 mb-3">
                {day}
              </p>
              <ul className="space-y-4">
                {items.map((a) => (
                  <li key={a.id} className="border-b border-line/50 pb-4 last:border-none">
                    <a
                      href={a.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-serif text-lg text-paper hover:text-signal transition leading-snug"
                    >
                      {a.title}
                    </a>
                    <p className="font-mono text-[11px] tracking-wide text-muted uppercase mt-1.5">
                      {a.companyName}
                      {a.source ? ` · ${a.source}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
