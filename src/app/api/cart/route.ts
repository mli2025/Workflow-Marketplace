import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const items = await prisma.cartItem.findMany({
    where: { userId: user.userId },
    include: {
      user: false,
    },
    orderBy: { createdAt: "desc" },
  });

  const serviceIds = items.map((i) => i.serviceId);
  const services = await prisma.service.findMany({
    where: { id: { in: serviceIds } },
    select: { id: true, name: true, description: true, price: true },
  });

  const serviceMap = Object.fromEntries(services.map((s) => [s.id, s]));
  const cartItems = items.map((item) => ({
    ...item,
    service: serviceMap[item.serviceId] || null,
  }));

  return NextResponse.json({ cartItems });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { serviceId } = await req.json();
  if (!serviceId) {
    return NextResponse.json({ error: "serviceId required" }, { status: 400 });
  }

  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service || service.status !== "APPROVED") {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  const alreadyOwned = await prisma.orderItem.findFirst({
    where: {
      serviceId,
      order: { userId: user.userId, status: "COMPLETED" },
    },
  });
  if (alreadyOwned) {
    return NextResponse.json({ error: "Already purchased", owned: true }, { status: 409 });
  }

  await prisma.cartItem.upsert({
    where: { userId_serviceId: { userId: user.userId, serviceId } },
    update: {},
    create: { userId: user.userId, serviceId },
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { serviceId } = await req.json();
  if (!serviceId) {
    return NextResponse.json({ error: "serviceId required" }, { status: 400 });
  }

  await prisma.cartItem.deleteMany({
    where: { userId: user.userId, serviceId },
  });

  return NextResponse.json({ success: true });
}
