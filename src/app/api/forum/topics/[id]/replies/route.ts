import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const topic = await prisma.forumTopic.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, nickname: true } },
      replies: {
        orderBy: { createdAt: "asc" },
        include: { user: { select: { id: true, nickname: true } } },
      },
    },
  });

  if (!topic) {
    return NextResponse.json({ error: "Topic not found" }, { status: 404 });
  }

  return NextResponse.json({ topic });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { content } = await req.json();

  if (!content) {
    return NextResponse.json({ error: "content required" }, { status: 400 });
  }

  const reply = await prisma.forumReply.create({
    data: { content, userId: user.userId, topicId: id },
  });

  return NextResponse.json({ reply }, { status: 201 });
}
