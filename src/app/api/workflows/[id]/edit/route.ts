import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const workflow = await prisma.workflow.findUnique({
    where: { id },
    include: {
      services: { select: { serviceId: true } },
    },
  });

  if (!workflow) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (workflow.userId !== user.userId && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({
    workflow: {
      id: workflow.id,
      title: workflow.title,
      description: workflow.description,
      jsonPayload: workflow.jsonPayload,
      screenshotUrls: workflow.screenshotUrls,
      status: workflow.status,
      serviceIds: workflow.services.map((s) => s.serviceId),
    },
  });
}
