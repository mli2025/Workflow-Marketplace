import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit")) || 12));
  const skip = (page - 1) * limit;

  const [services, total] = await Promise.all([
    prisma.service.findMany({
      where: { status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: {
        user: { select: { id: true, nickname: true } },
      },
    }),
    prisma.service.count({ where: { status: "APPROVED" } }),
  ]);

  return NextResponse.json({ services, total, page, limit });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { name, description, price, configDoc, tarPath } = body;

  if (!name || !description || !configDoc) {
    return NextResponse.json(
      { error: "name, description, configDoc are required" },
      { status: 400 }
    );
  }

  const service = await prisma.service.create({
    data: {
      name,
      description,
      price: Number(price) || 0,
      configDoc,
      tarPath: tarPath || null,
      authorType: user.role === "ADMIN" ? "OFFICIAL" : "USER",
      status: user.role === "ADMIN" ? "APPROVED" : "PENDING",
      userId: user.userId,
    },
  });

  return NextResponse.json({ service }, { status: 201 });
}
