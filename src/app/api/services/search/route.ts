import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";

  const services = await prisma.service.findMany({
    where: {
      OR: [
        { status: "APPROVED" },
        { userId: user.userId },
      ],
      ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
    },
    select: { id: true, name: true, price: true, status: true },
    orderBy: { name: "asc" },
    take: 50,
  });

  return NextResponse.json({ services });
}
