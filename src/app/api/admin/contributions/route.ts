import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [workflows, services] = await Promise.all([
    prisma.workflow.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        status: true,
        viewCount: true,
        createdAt: true,
        authorType: true,
        user: { select: { id: true, nickname: true } },
      },
    }),
    prisma.service.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        price: true,
        status: true,
        viewCount: true,
        createdAt: true,
        authorType: true,
        user: { select: { id: true, nickname: true } },
      },
    }),
  ]);

  const workflowIds = workflows.map((w) => w.id);
  const serviceIds = services.map((s) => s.id);

  const [workflowFavCounts, serviceFavCounts, servicePurchaseCounts] =
    await Promise.all([
      prisma.favorite.groupBy({
        by: ["targetId"],
        where: { targetType: "WORKFLOW", targetId: { in: workflowIds } },
        _count: { id: true },
      }),
      prisma.favorite.groupBy({
        by: ["targetId"],
        where: { targetType: "SERVICE", targetId: { in: serviceIds } },
        _count: { id: true },
      }),
      prisma.orderItem.groupBy({
        by: ["serviceId"],
        where: { serviceId: { in: serviceIds } },
        _count: { id: true },
      }),
    ]);

  const wfFavMap = Object.fromEntries(
    workflowFavCounts.map((r) => [r.targetId, r._count.id])
  );
  const sFavMap = Object.fromEntries(
    serviceFavCounts.map((r) => [r.targetId, r._count.id])
  );
  const sPurchaseMap = Object.fromEntries(
    servicePurchaseCounts.map((r) => [r.serviceId, r._count.id])
  );

  const enrichedWorkflows = workflows.map((w) => ({
    ...w,
    favoriteCount: wfFavMap[w.id] || 0,
  }));

  const enrichedServices = services.map((s) => ({
    ...s,
    favoriteCount: sFavMap[s.id] || 0,
    purchaseCount: sPurchaseMap[s.id] || 0,
  }));

  return NextResponse.json({
    workflows: enrichedWorkflows,
    services: enrichedServices,
  });
}
