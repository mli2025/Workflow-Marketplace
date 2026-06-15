import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = await prisma.order.findMany({
    where: { userId: user.userId },
    orderBy: { createdAt: "desc" },
    include: {
      items: {
        include: {
          service: { select: { id: true, name: true, description: true } },
        },
      },
    },
  });

  return NextResponse.json({ orders });
}

export async function POST() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cartItems = await prisma.cartItem.findMany({
    where: { userId: user.userId },
  });

  if (cartItems.length === 0) {
    return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  }

  const serviceIds = cartItems.map((i) => i.serviceId);
  const services = await prisma.service.findMany({
    where: { id: { in: serviceIds }, status: "APPROVED" },
  });

  if (services.length === 0) {
    return NextResponse.json({ error: "No valid services in cart" }, { status: 400 });
  }

  const total = services.reduce((sum, s) => sum + s.price, 0);

  const order = await prisma.order.create({
    data: {
      userId: user.userId,
      total,
      status: "COMPLETED",
      items: {
        create: services.map((s) => ({
          serviceId: s.id,
          price: s.price,
        })),
      },
    },
    include: { items: true },
  });

  await prisma.cartItem.deleteMany({ where: { userId: user.userId } });

  return NextResponse.json({ order }, { status: 201 });
}
