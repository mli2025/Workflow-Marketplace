"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

interface TopicUser {
  nickname: string;
}

interface Reply {
  id: string;
  content: string;
  createdAt: string;
  user: TopicUser;
}

interface Topic {
  id: string;
  title: string;
  content: string;
  createdAt?: string;
  user: TopicUser;
  replies: Reply[];
}

interface TopicDetailResponse {
  topic: Topic;
}

export default function TopicDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const { user } = useAuth();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [loading, setLoading] = useState(true);
  const [replyContent, setReplyContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchTopic = async () => {
      try {
        const res = await fetch(`/api/forum/topics/${id}/replies`);
        if (res.ok) {
          const data: TopicDetailResponse = await res.json();
          setTopic(data.topic);
        } else {
          setTopic(null);
        }
      } catch {
        setTopic(null);
      } finally {
        setLoading(false);
      }
    };
    fetchTopic();
  }, [id]);

  const handlePostReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !topic) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/forum/topics/${id}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: replyContent }),
      });
      if (res.ok) {
        setReplyContent("");
        const data: TopicDetailResponse = await fetch(`/api/forum/topics/${id}/replies`).then((r) =>
          r.json()
        );
        setTopic(data.topic);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString("zh-CN", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <div className="animate-spin w-10 h-10 border-2 border-indigo-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!topic) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-gray-600 mb-4">主题不存在或已被删除</p>
          <Link
            href="/community"
            className="text-indigo-600 hover:text-indigo-700 font-medium"
          >
            返回论坛
          </Link>
        </div>
      </div>
    );
  }

  const sortedReplies = [...(topic.replies ?? [])].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/community"
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-6"
        >
          返回论坛
        </Link>

        <article className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 mb-6">
          <h1 className="text-xl font-bold text-gray-900 mb-2">{topic.title}</h1>
          <p className="text-sm text-gray-500 mb-4">
            {topic.user?.nickname ?? "匿名"}
            {topic.createdAt && ` · ${formatDate(topic.createdAt)}`}
          </p>
          <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap">
            {topic.content}
          </div>
        </article>

        <section className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            回复 ({sortedReplies.length})
          </h2>
          {sortedReplies.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-500 text-sm">
              暂无回复
            </div>
          ) : (
            <ul className="space-y-4">
              {sortedReplies.map((r) => (
                <li
                  key={r.id}
                  className="bg-white rounded-xl border border-gray-200 shadow-sm p-4"
                >
                  <p className="text-sm text-gray-500 mb-2">
                    {r.user?.nickname ?? "匿名"} · {formatDate(r.createdAt)}
                  </p>
                  <div className="text-gray-700 whitespace-pre-wrap">{r.content}</div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {user ? (
          <form
            onSubmit={handlePostReply}
            className="bg-white rounded-xl border border-gray-200 shadow-sm p-6"
          >
            <label className="block text-sm font-medium text-gray-700 mb-2">发表回复</label>
            <textarea
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              required
              rows={4}
              placeholder="写下你的回复..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent mb-4"
            />
            <button
              type="submit"
              disabled={submitting}
              className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? "发布中..." : "发布回复"}
            </button>
          </form>
        ) : (
          <div className="bg-gray-50 rounded-xl border border-gray-200 p-6 text-center text-gray-500 text-sm">
            <Link href={`/login?redirect=/community/${id}`} className="text-indigo-600 hover:underline">
              登录
            </Link>
            后即可回复
          </div>
        )}
      </div>
    </div>
  );
}