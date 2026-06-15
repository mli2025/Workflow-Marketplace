import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [
    pendingWorkflows,
    pendingServices,
    approvedWorkflows,
    approvedServices,
    rejectedWorkflows,
    rejectedServices,
    totalUsers,
    totalOrders,
  ] = await Promise.all([
    prisma.workflow.count({ where: { status: "PENDING" } }),
    prisma.service.count({ where: { status: "PENDING" } }),
    prisma.workflow.count({ where: { status: "APPROVED" } }),
    prisma.service.count({ where: { status: "APPROVED" } }),
    prisma.workflow.count({ where: { status: "REJECTED" } }),
    prisma.service.count({ where: { status: "REJECTED" } }),
    prisma.user.count(),
    prisma.order.count(),
  ]);

  return NextResponse.json({
    pendingWorkflows,
    pendingServices,
    approvedWorkflows,
    approvedServices,
    rejectedWorkflows,
    rejectedServices,
    totalUsers,
    totalOrders,
  });
}
