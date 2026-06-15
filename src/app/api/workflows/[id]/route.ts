import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }

  const { id } = await params;

  const workflow = await prisma.workflow.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, nickname: true } },
      services: {
        include: {
          service: {
            select: {
              id: true, name: true, description: true, price: true,
              configDoc: true, authorType: true,
              user: { select: { nickname: true } },
            },
          },
        },
      },
    },
  });

  if (!workflow || workflow.status !== "APPROVED") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.workflow.update({
    where: { id },
    data: { viewCount: { increment: 1 } },
  });

  const serviceIds = workflow.services.map((ws) => ws.service.id);
  let ownedServiceIds: string[] = [];
  if (serviceIds.length > 0) {
    const ownedItems = await prisma.orderItem.findMany({
      where: {
        serviceId: { in: serviceIds },
        order: { userId: user.userId, status: "COMPLETED" },
      },
      select: { serviceId: true },
    });
    ownedServiceIds = [...new Set(ownedItems.map((i) => i.serviceId))];
  }

  return NextResponse.json({ workflow, ownedServiceIds });
}

export async function PUT(req: NextRequest, { params }: Params) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const workflow = await prisma.workflow.findUnique({ where: { id } });
  if (!workflow) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (workflow.userId !== user.userId && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { title, description, jsonPayload, screenshotUrls, serviceIds } = body;

  if (!title || !description || !jsonPayload) {
    return NextResponse.json(
      { error: "title, description, jsonPayload are required" },
      { status: 400 }
    );
  }

  if (serviceIds !== undefined) {
    await prisma.workflowService.deleteMany({ where: { workflowId: id } });
    if (serviceIds.length > 0) {
      await prisma.workflowService.createMany({
        data: serviceIds.map((sid: string) => ({ workflowId: id, serviceId: sid })),
      });
    }
  }

  const updated = await prisma.workflow.update({
    where: { id },
    data: {
      title,
      description,
      jsonPayload,
      screenshotUrls: screenshotUrls ?? workflow.screenshotUrls,
      status: "PENDING",
    },
  });

  return NextResponse.json({ workflow: updated });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const workflow = await prisma.workflow.findUnique({ where: { id } });
  if (!workflow) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const isOwner = workflow.userId === user.userId;
  const isAdmin = user.role === "ADMIN";
  if (!isOwner && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { action } = await req.json();

  if (action === "archive") {
    if (workflow.status === "ARCHIVED") {
      return NextResponse.json({ error: "Already archived" }, { status: 400 });
    }
    await prisma.workflow.update({ where: { id }, data: { status: "ARCHIVED" } });
    return NextResponse.json({ success: true, status: "ARCHIVED" });
  }

  if (action === "relist") {
    if (!isOwner) {
      return NextResponse.json({ error: "Only owner can relist" }, { status: 403 });
    }
    if (workflow.status !== "ARCHIVED") {
      return NextResponse.json({ error: "Only archived can be relisted" }, { status: 400 });
    }
    await prisma.workflow.update({ where: { id }, data: { status: "PENDING" } });
    return NextResponse.json({ success: true, status: "PENDING" });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
