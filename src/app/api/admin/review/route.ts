import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import type { ReviewStatus } from "@/generated/prisma";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [workflows, services] = await Promise.all([
    prisma.workflow.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      include: { user: { select: { id: true, nickname: true } } },
    }),
    prisma.service.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      include: { user: { select: { id: true, nickname: true } } },
    }),
  ]);

  return NextResponse.json({ workflows, services });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { type, id, action } = await req.json();

  if (!type || !id || !["approve", "reject", "archive"].includes(action)) {
    return NextResponse.json(
      { error: "type, id, and action (approve|reject|archive) required" },
      { status: 400 }
    );
  }

  const statusMap: Record<string, ReviewStatus> = {
    approve: "APPROVED",
    reject: "REJECTED",
    archive: "ARCHIVED",
  };
  const status = statusMap[action];

  if (type === "workflow") {
    await prisma.workflow.update({ where: { id }, data: { status } });
  } else if (type === "service") {
    await prisma.service.update({ where: { id }, data: { status } });
  } else {
    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  }

  return NextResponse.json({ success: true, status });
}
