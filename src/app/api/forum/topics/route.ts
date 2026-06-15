import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit")) || 20));
  const skip = (page - 1) * limit;

  const [topics, total] = await Promise.all([
    prisma.forumTopic.findMany({
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: {
        user: { select: { id: true, nickname: true } },
        _count: { select: { replies: true } },
      },
    }),
    prisma.forumTopic.count(),
  ]);

  return NextResponse.json({ topics, total, page, limit });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { title, content } = await req.json();
  if (!title || !content) {
    return NextResponse.json(
      { error: "title and content required" },
      { status: 400 }
    );
  }

  const topic = await prisma.forumTopic.create({
    data: { title, content, userId: user.userId },
  });

  return NextResponse.json({ topic }, { status: 201 });
}
