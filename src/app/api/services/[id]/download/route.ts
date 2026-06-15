import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getStoragePath } from "@/lib/storage";
import fs from "fs/promises";
import path from "path";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const service = await prisma.service.findUnique({ where: { id } });
  if (!service || !service.tarPath) {
    return NextResponse.json({ error: "Service or file not found" }, { status: 404 });
  }

  if (service.price > 0) {
    const owned = await prisma.orderItem.findFirst({
      where: {
        serviceId: id,
        order: { userId: user.userId, status: "COMPLETED" },
      },
    });

    if (!owned && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Purchase required to download" },
        { status: 403 }
      );
    }
  }

  const filePath = getStoragePath(service.tarPath);
  try {
    const buffer = await fs.readFile(filePath);
    const fileName = path.basename(service.tarPath);
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found on disk" }, { status: 404 });
  }
}
