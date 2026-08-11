import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// DELETE: remove a company from the current user's tracked list.
// The Company row itself stays (other users may still track it) unless
// this was the last subscriber, in which case we clean it up.
export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const companyId = params.id;

  await prisma.subscription.deleteMany({ where: { userId, companyId } });

  const remaining = await prisma.subscription.count({ where: { companyId } });
  if (remaining === 0) {
    await prisma.company.delete({ where: { id: companyId } }).catch(() => {});
  }

  return NextResponse.json({ ok: true });
}
