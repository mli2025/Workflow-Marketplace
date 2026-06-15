import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const workflowId = searchParams.get("workflowId");

  if (!workflowId) {
    return NextResponse.json({ error: "workflowId required" }, { status: 400 });
  }

  const comments = await prisma.comment.findMany({
    where: { workflowId, parentId: null },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, nickname: true } },
      replies: {
        orderBy: { createdAt: "asc" },
        include: { user: { select: { id: true, nickname: true } } },
      },
    },
  });

  return NextResponse.json({ comments });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { workflowId, content, parentId } = await req.json();
  if (!content) {
    return NextResponse.json({ error: "content required" }, { status: 400 });
  }

  const comment = await prisma.comment.create({
    data: {
      content,
      userId: user.userId,
      workflowId: workflowId || null,
      parentId: parentId || null,
    },
  });

  return NextResponse.json({ comment }, { status: 201 });
}
