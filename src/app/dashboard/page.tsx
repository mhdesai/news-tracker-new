import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import CompanyManager from "@/components/CompanyManager";
import SignOutButton from "@/components/SignOutButton";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) redirect("/login");

  const subscriptions = await prisma.subscription.findMany({
    where: { userId },
    include: {
      company: {
        include: {
          articles: { orderBy: { createdAt: "desc" }, take: 15 },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const companies = subscriptions.map((s) => s.company);

  const now = new Date();
  const lastRefresh = describeLastSlot(now);
  const nextRefresh = describeNextSlot(now);

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-panel/60">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <p className="font-mono text-[11px] tracking-[0.15em] text-muted uppercase">
              Wire Desk
            </p>
            <p className="font-mono text-[11px] text-signal mt-0.5">
              LAST UPDATE {lastRefresh} &middot; NEXT UPDATE ~{nextRefresh}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-muted text-sm hidden sm:inline">{session?.user?.email}</span>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-10">
        <h1 className="font-display font-extrabold text-3xl text-paper mb-1">
          Your companies
        </h1>
        <p className="text-muted mb-8">
          Tracked once a day. New stories land here and in your inbox.
        </p>
        <CompanyManager initialCompanies={companies} />
      </main>
    </div>
  );
}

// Cron runs once a day at 12:00 UTC (see vercel.json). These helpers just
// describe the nearest slot in the visitor's local time for the ticker bar.
function describeLastSlot(now: Date) {
  const today = todaySlotUTC(now);
  const last = today <= now ? today : shiftDay(today, -1);
  return formatLocal(last);
}
function describeNextSlot(now: Date) {
  const today = todaySlotUTC(now);
  const next = today > now ? today : shiftDay(today, 1);
  return formatLocal(next);
}
function todaySlotUTC(now: Date) {
  const d = new Date(now);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12, 0));
}
function shiftDay(d: Date, days: number) {
  const copy = new Date(d);
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}
function formatLocal(d: Date) {
  return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}
