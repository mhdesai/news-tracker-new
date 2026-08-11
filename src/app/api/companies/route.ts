import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET: list the current user's tracked companies + their recent articles
export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const subscriptions = await prisma.subscription.findMany({
    where: { userId },
    include: {
      company: {
        include: {
          articles: {
            orderBy: { createdAt: "desc" },
            take: 15,
          },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const companies = subscriptions.map((s) => s.company);
  return NextResponse.json({ companies });
}

// POST: add a company to the current user's tracked list
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const name = (body?.name || "").trim();
  if (!name) {
    return NextResponse.json({ error: "Company name is required" }, { status: 400 });
  }
  if (name.length > 120) {
    return NextResponse.json({ error: "Name is too long" }, { status: 400 });
  }

  // Optional extra search keywords to disambiguate (e.g. "Acme Corp software")
  const query = ((body?.query as string) || name).trim();

  const company = await prisma.company.upsert({
    where: { query },
    update: {},
    create: { name, query },
  });

  await prisma.subscription.upsert({
    where: { userId_companyId: { userId, companyId: company.id } },
    update: {},
    create: { userId, companyId: company.id },
  });

  return NextResponse.json({ company }, { status: 201 });
}
