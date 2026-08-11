import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fetchNewsForCompany } from "@/lib/news";
import { sendDigestEmail, type DigestGroup } from "@/lib/email";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Daily refresh job (runs on Vercel's free Hobby plan, which allows one
// cron trigger per day; bump the schedule in vercel.json to run more
// often if you're on Pro). Vercel Cron calls this with
// `Authorization: Bearer $CRON_SECRET` automatically once CRON_SECRET
// is set as an env var — see vercel.json for the schedule.
export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const companies = await prisma.company.findMany();
  let newArticleCount = 0;

  // Fetch + store new articles for every tracked company.
  const results = await Promise.allSettled(
    companies.map(async (company) => {
      const fetched = await fetchNewsForCompany(company.query);

      for (const item of fetched) {
        try {
          await prisma.article.create({
            data: {
              companyId: company.id,
              title: item.title,
              link: item.link,
              source: item.source,
              publishedAt: item.publishedAt,
            },
          });
          newArticleCount += 1;
        } catch {
          // Unique constraint on `link` — article already seen. Skip.
        }
      }
    })
  );

  const failures = results.filter((r) => r.status === "rejected").length;

  // Build and send one digest per user covering every company they follow.
  const unnotified = await prisma.article.findMany({
    where: { notified: false },
    include: { company: true },
    orderBy: { createdAt: "desc" },
  });

  let emailsSent = 0;

  if (unnotified.length > 0) {
    const companyIds = [...new Set(unnotified.map((a) => a.companyId))];

    const subscriptions = await prisma.subscription.findMany({
      where: { companyId: { in: companyIds } },
      include: { user: true },
    });

    type ArticleStub = { title: string; link: string; source: string | null };
    const userMap = new Map<
      string,
      { email: string; groups: Map<string, ArticleStub[]> }
    >();

    for (const sub of subscriptions) {
      if (!sub.user.email) continue;
      const companyArticles = unnotified.filter(
        (a) => a.companyId === sub.companyId
      );
      if (companyArticles.length === 0) continue;

      if (!userMap.has(sub.userId)) {
        userMap.set(sub.userId, { email: sub.user.email, groups: new Map() });
      }
      const entry = userMap.get(sub.userId)!;
      entry.groups.set(
        sub.companyId,
        companyArticles.map((a) => ({
          title: a.title,
          link: a.link,
          source: a.source,
        }))
      );
    }

    const companyNameById = new Map<string, string>(
      companies.map((c) => [c.id, c.name])
    );

    for (const [, { email, groups }] of userMap) {
      const digestGroups: DigestGroup[] = [...groups.entries()].map(
        ([companyId, articles]) => ({
          companyName: companyNameById.get(companyId) || "Company",
          articles,
        })
      );
      try {
        await sendDigestEmail(email, digestGroups);
        emailsSent += 1;
      } catch (err) {
        console.error(`Failed to send digest to ${email}`, err);
      }
    }

    await prisma.article.updateMany({
      where: { id: { in: unnotified.map((a) => a.id) } },
      data: { notified: true },
    });
  }

  return NextResponse.json({
    companiesChecked: companies.length,
    companyFetchFailures: failures,
    newArticles: newArticleCount,
    emailsSent,
  });
}
