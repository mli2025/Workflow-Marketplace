import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const service = await prisma.service.findUnique({
    where: { id },
    include: { user: { select: { id: true, nickname: true } } },
  });

  if (!service) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ service });
}

export async function PUT(req: NextRequest, { params }: Params) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const service = await prisma.service.findUnique({ where: { id } });
  if (!service) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (service.userId !== user.userId && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { name, description, price, configDoc, tarPath } = body;

  if (!name || !description || !configDoc) {
    return NextResponse.json(
      { error: "name, description, configDoc are required" },
      { status: 400 }
    );
  }

  const updated = await prisma.service.update({
    where: { id },
    data: {
      name,
      description,
      price: Number(price) || 0,
      configDoc,
      tarPath: tarPath !== undefined ? tarPath : service.tarPath,
      status: "PENDING",
    },
  });

  return NextResponse.json({ service: updated });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const service = await prisma.service.findUnique({ where: { id } });
  if (!service) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const isOwner = service.userId === user.userId;
  const isAdmin = user.role === "ADMIN";
  if (!isOwner && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { action } = await req.json();

  if (action === "archive") {
    if (service.status === "ARCHIVED") {
      return NextResponse.json({ error: "Already archived" }, { status: 400 });
    }
    await prisma.service.update({ where: { id }, data: { status: "ARCHIVED" } });
    return NextResponse.json({ success: true, status: "ARCHIVED" });
  }

  if (action === "relist") {
    if (!isOwner) {
      return NextResponse.json({ error: "Only owner can relist" }, { status: 403 });
    }
    if (service.status !== "ARCHIVED") {
      return NextResponse.json({ error: "Only archived can be relisted" }, { status: 400 });
    }
    await prisma.service.update({ where: { id }, data: { status: "PENDING" } });
    return NextResponse.json({ success: true, status: "PENDING" });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
