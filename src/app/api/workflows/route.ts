import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit")) || 12));
  const skip = (page - 1) * limit;

  const [workflows, total] = await Promise.all([
    prisma.workflow.findMany({
      where: { status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: {
        user: { select: { id: true, nickname: true } },
        services: {
          include: { service: { select: { id: true, name: true, price: true } } },
        },
      },
    }),
    prisma.workflow.count({ where: { status: "APPROVED" } }),
  ]);

  return NextResponse.json({ workflows, total, page, limit });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { title, description, jsonPayload, screenshotUrls, serviceIds } = body;

  if (!title || !description || !jsonPayload) {
    return NextResponse.json(
      { error: "title, description, jsonPayload are required" },
      { status: 400 }
    );
  }

  const workflow = await prisma.workflow.create({
    data: {
      title,
      description,
      jsonPayload,
      screenshotUrls: screenshotUrls || [],
      authorType: user.role === "ADMIN" ? "OFFICIAL" : "USER",
      status: user.role === "ADMIN" ? "APPROVED" : "PENDING",
      userId: user.userId,
      services: serviceIds?.length
        ? {
            create: serviceIds.map((sid: string) => ({ serviceId: sid })),
          }
        : undefined,
    },
  });

  return NextResponse.json({ workflow }, { status: 201 });
}
