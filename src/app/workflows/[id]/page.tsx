"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import MarkdownRenderer from "@/components/MarkdownRenderer";

interface ServiceData {
  id: string;
  name: string;
  description: string;
  price: number;
  configDoc: string;
  authorType: string;
  user: { nickname: string } | null;
}

interface WorkflowData {
  id: string;
  title: string;
  description: string;
  jsonPayload: string;
  authorType: string;
  viewCount: number;
  screenshotUrls: string[];
  user: { nickname: string } | null;
  services: { service: ServiceData }[];
}

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  user: { id: string; nickname: string };
  replies: { id: string; content: string; createdAt: string; user: { nickname: string } }[];
}

export default function WorkflowDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { user } = useAuth();
  const [workflow, setWorkflow] = useState<WorkflowData | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const [commentContent, setCommentContent] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [cartAdding, setCartAdding] = useState<string | null>(null);
  const [favoriteStates, setFavoriteStates] = useState<Record<string, boolean>>({});
  const [ownedServices, setOwnedServices] = useState<Set<string>>(new Set());
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [jsonCopied, setJsonCopied] = useState(false);

  const fetchWorkflow = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setUnauthorized(false);
    const res = await fetch(`/api/workflows/${id}`);
    if (res.status === 401) {
      setUnauthorized(true);
      setWorkflow(null);
    } else if (res.ok) {
      const data = await res.json();
      setWorkflow(data.workflow);
      if (data.ownedServiceIds) {
        setOwnedServices(new Set(data.ownedServiceIds));
      }
    } else {
      setWorkflow(null);
    }
    setLoading(false);
  }, [id]);

  const fetchComments = useCallback(async () => {
    if (!id) return;
    const res = await fetch(`/api/comments?workflowId=${id}`);
    if (res.ok) {
      const data = await res.json();
      setComments(data.comments || []);
    }
  }, [id]);

  useEffect(() => {
    fetchWorkflow();
  }, [fetchWorkflow]);

  useEffect(() => {
    if (workflow) fetchComments();
  }, [workflow, fetchComments]);

  const handleAddToCart = async (serviceId: string) => {
    if (!user) { router.push("/login"); return; }
    setCartAdding(serviceId);
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceId }),
    });
    setCartAdding(null);
    if (res.status === 401) { router.push("/login"); }
  };

  const handleFavorite = async (serviceId: string) => {
    if (!user) { router.push("/login"); return; }
    const res = await fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType: "SERVICE", targetId: serviceId }),
    });
    if (res.status === 401) { router.push("/login"); return; }
    const data = await res.json();
    setFavoriteStates((s) => ({ ...s, [serviceId]: data.favorited }));
  };

  const handleCopyJson = async () => {
    if (!workflow?.jsonPayload) return;
    try {
      await navigator.clipboard.writeText(workflow.jsonPayload);
      setJsonCopied(true);
      setTimeout(() => setJsonCopied(false), 2000);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = workflow.jsonPayload;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setJsonCopied(true);
      setTimeout(() => setJsonCopied(false), 2000);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentContent.trim() || !user) return;
    setPostingComment(true);
    const res = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workflowId: id, content: commentContent.trim() }),
    });
    setPostingComment(false);
    setCommentContent("");
    if (res.status === 401) { router.push("/login"); return; }
    if (res.ok) fetchComments();
  };

  const formatDate = (s: string) => {
    const d = new Date(s);
    return d.toLocaleDateString("zh-CN", {
      year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl animate-pulse px-6 py-12">
        <div className="h-10 max-w-[75%] rounded-lg bg-slate-200" />
        <div className="mt-4 h-4 max-w-[50%] rounded bg-slate-200" />
        <div className="mt-8 aspect-[16/9] rounded-xl bg-slate-200" />
      </div>
    );
  }

  if (unauthorized) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24">
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-lg">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h2 className="mt-6 text-xl font-semibold text-slate-900">请登录以查看工作流详情</h2>
          <p className="mt-2 text-slate-500">登录后即可查看完整工作流、关联服务并参与讨论</p>
          <Link href="/login" className="mt-8 inline-flex rounded-xl bg-indigo-600 px-8 py-3 font-semibold text-white transition-colors hover:bg-indigo-500">
            去登录
          </Link>
        </div>
      </div>
    );
  }

  if (!workflow) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <p className="text-slate-500">工作流不存在或已被移除</p>
        <Link href="/workflows" className="mt-4 inline-block text-indigo-600 hover:text-indigo-500">返回工作流列表</Link>
      </div>
    );
  }

  const authorLabel = workflow.authorType === "OFFICIAL" ? "官方" : workflow.user?.nickname || "匿名";
  const screenshots = workflow.screenshotUrls || [];
  const hasScreenshots = screenshots.length > 0;

  return (
    <div className="min-h-screen bg-slate-50/50">
      <div className="mx-auto max-w-5xl px-6 py-12">
        {/* 截图轮播 */}
        {hasScreenshots && (
          <div className="mb-8 overflow-hidden rounded-2xl border border-slate-200/80 bg-black">
            <div className="relative">
              <img
                src={screenshots[carouselIdx]}
                alt={`截图 ${carouselIdx + 1}`}
                className="mx-auto max-h-[500px] w-full object-contain"
              />
              {screenshots.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setCarouselIdx((i) => (i - 1 + screenshots.length) % screenshots.length)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition-colors hover:bg-black/70"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCarouselIdx((i) => (i + 1) % screenshots.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition-colors hover:bg-black/70"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                  </button>
                </>
              )}
              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
                {screenshots.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setCarouselIdx(i)}
                    className={`h-2 rounded-full transition-all ${i === carouselIdx ? "w-6 bg-white" : "w-2 bg-white/50"}`}
                  />
                ))}
              </div>
            </div>
            {screenshots.length > 1 && (
              <div className="flex gap-2 overflow-x-auto bg-slate-900/80 p-3">
                {screenshots.map((url, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setCarouselIdx(i)}
                    className={`flex-shrink-0 overflow-hidden rounded-lg border-2 transition-all ${i === carouselIdx ? "border-indigo-400" : "border-transparent opacity-60 hover:opacity-90"}`}
                  >
                    <img src={url} alt={`缩略图 ${i + 1}`} className="h-16 w-24 object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">{workflow.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <span className={`inline-flex rounded-full px-3 py-1 text-sm font-medium ${workflow.authorType === "OFFICIAL" ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-600"}`}>
              {authorLabel}
            </span>
            <span className="flex items-center gap-1.5 text-sm text-slate-500">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              {workflow.viewCount} 次浏览
            </span>
          </div>
          <div className="mt-6 prose prose-slate max-w-none">
            <MarkdownRenderer content={workflow.description} />
          </div>

          {/* 复制工作流 JSON 按钮 */}
          <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900">工作流 JSON</h3>
                <p className="mt-1 text-sm text-slate-500">复制此 JSON 并导入到你的 Arbore 中即可使用</p>
              </div>
              <button
                type="button"
                onClick={handleCopyJson}
                className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium transition-all ${
                  jsonCopied
                    ? "bg-emerald-600 text-white"
                    : "bg-indigo-600 text-white hover:bg-indigo-500"
                }`}
              >
                {jsonCopied ? (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    已复制
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                    复制工作流 JSON
                  </>
                )}
              </button>
            </div>
            <pre className="mt-4 max-h-48 overflow-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-300">
              <code>{(() => { try { return JSON.stringify(JSON.parse(workflow.jsonPayload), null, 2); } catch { return workflow.jsonPayload; } })()}</code>
            </pre>
          </div>
        </div>

        {/* 关联服务 */}
        {workflow.services?.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl font-semibold text-slate-900">关联服务</h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              {workflow.services.map(({ service }) => {
                const owned = ownedServices.has(service.id);
                const isFree = service.price === 0;
                return (
                  <div key={service.id} className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <h3 className="font-semibold text-slate-900">{service.name}</h3>
                    <div className="mt-2 text-sm text-slate-500 line-clamp-3">
                      <MarkdownRenderer content={service.description} />
                    </div>
                    <p className="mt-3 text-lg font-medium text-indigo-600">
                      {isFree ? "免费" : `¥${service.price} 元`}
                    </p>
                    <div className="mt-4 flex gap-3">
                      {owned || isFree ? (
                        <a
                          href={`/api/services/${service.id}/download`}
                          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-500"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                          {owned ? "已购买 · 下载" : "免费 · 下载"}
                        </a>
                      ) : (
                        <button
                          onClick={() => handleAddToCart(service.id)}
                          disabled={cartAdding === service.id}
                          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-70"
                        >
                          {cartAdding === service.id ? "添加中..." : "加入购物车"}
                        </button>
                      )}
                      <button
                        onClick={() => handleFavorite(service.id)}
                        className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        {favoriteStates[service.id] ? "已收藏" : "收藏"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 讨论区 */}
        <section className="mt-12">
          <h2 className="text-xl font-semibold text-slate-900">讨论区</h2>
          {user ? (
            <form onSubmit={handlePostComment} className="mt-6">
              <textarea
                value={commentContent}
                onChange={(e) => setCommentContent(e.target.value)}
                placeholder="发表评论..."
                rows={3}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-900 placeholder:text-slate-400 focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              <button
                type="submit"
                disabled={postingComment || !commentContent.trim()}
                className="mt-3 rounded-lg bg-indigo-600 px-6 py-2.5 font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-50"
              >
                {postingComment ? "发送中..." : "发表评论"}
              </button>
            </form>
          ) : (
            <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <Link href="/login" className="font-medium underline hover:no-underline">请登录</Link>后参与讨论
            </p>
          )}
          <div className="mt-8 space-y-6">
            {comments.length === 0 ? (
              <p className="py-8 text-center text-slate-500">暂无评论</p>
            ) : (
              comments.map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-200/80 bg-white p-4">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-900">{c.user.nickname}</span>
                    <span className="text-xs text-slate-400">{formatDate(c.createdAt)}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-slate-600">{c.content}</p>
                  {c.replies?.length > 0 && (
                    <div className="mt-4 space-y-3 border-l-2 border-slate-100 pl-4">
                      {c.replies.map((r) => (
                        <div key={r.id}>
                          <span className="text-sm font-medium text-slate-700">{r.user.nickname}</span>
                          <span className="ml-2 text-xs text-slate-400">{formatDate(r.createdAt)}</span>
                          <p className="mt-0.5 text-sm text-slate-600">{r.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
