"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

interface WorkflowItem {
  id: string;
  title: string;
  description: string;
  status: string;
  createdAt: string;
  user: { nickname: string };
}

interface ServiceItem {
  id: string;
  name: string;
  description: string;
  price: number;
  status: string;
  createdAt: string;
  user: { nickname: string };
}

interface ReviewResponse {
  workflows: WorkflowItem[];
  services: ServiceItem[];
}

function formatDate(str: string) {
  try {
    const d = new Date(str);
    return d.toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return str;
  }
}

function truncate(s: string, maxLen: number) {
  if (!s) return "";
  return s.length <= maxLen ? s : s.slice(0, maxLen) + "...";
}

export default function AdminReviewPage() {
  const { user, loading } = useAuth();
  const [data, setData] = useState<ReviewResponse | null>(null);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchReview = async () => {
    try {
      const res = await fetch("/api/admin/review");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      } else {
        setData({ workflows: [], services: [] });
      }
    } catch {
      setData({ workflows: [], services: [] });
    } finally {
      setFetchLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role === "ADMIN") {
      fetchReview();
    } else {
      setFetchLoading(false);
    }
  }, [user]);

  const handleAction = async (
    type: "workflow" | "service",
    id: string,
    action: "approve" | "reject"
  ) => {
    const key = `${type}-${id}`;
    setActionLoading(key);
    try {
      const res = await fetch("/api/admin/review", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id, action }),
      });
      if (res.ok) {
        await fetchReview();
      }
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-gray-500 animate-pulse">加载中...</div>
      </div>
    );
  }

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
          <h1 className="text-xl font-semibold text-gray-900 mb-2">访问被拒绝</h1>
          <p className="text-gray-600 mb-6">
            您没有权限访问管理后台。仅管理员可进入。
          </p>
          <Link
            href="/"
            className="inline-flex items-center text-indigo-600 hover:text-indigo-700 font-medium"
          >
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  const workflows = data?.workflows ?? [];
  const services = data?.services ?? [];
  const isEmpty = workflows.length === 0 && services.length === 0;

  if (fetchLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-gray-500 animate-pulse">加载审核列表...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8 flex items-center gap-4">
        <Link
          href="/admin"
          className="text-sm text-gray-500 hover:text-gray-700"
        >
          返回管理后台
        </Link>
        <span className="text-gray-300">/</span>
        <h1 className="text-2xl font-bold text-gray-900">审核管理</h1>
      </div>

      {isEmpty ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center shadow-sm">
          <p className="text-gray-500 mb-2">暂无待审核内容</p>
          <p className="text-sm text-gray-400">
            当用户提交工作流或服务后，将在此显示。
          </p>
          <Link
            href="/admin"
            className="mt-6 inline-flex text-indigo-600 hover:text-indigo-700 font-medium text-sm"
          >
            返回管理后台
          </Link>
        </div>
      ) : (
        <div className="space-y-10">
          {workflows.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                待审核工作流
              </h2>
              <ul className="space-y-4">
                {workflows.map((w) => (
                  <li
                    key={w.id}
                    className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:border-gray-300 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-medium text-gray-900 truncate">
                          {w.title}
                        </h3>
                        <p className="text-sm text-gray-500 mt-0.5">
                          作者：{w.user?.nickname ?? "—"}
                        </p>
                        <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                          {truncate(w.description, 120)}
                        </p>
                        <p className="text-xs text-gray-400 mt-2">
                          {formatDate(w.createdAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <button
                          onClick={() =>
                            handleAction("workflow", w.id, "approve")
                          }
                          disabled={actionLoading === `workflow-${w.id}`}
                          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                        >
                          {actionLoading === `workflow-${w.id}` ? "处理中" : "通过"}
                        </button>
                        <button
                          onClick={() =>
                            handleAction("workflow", w.id, "reject")
                          }
                          disabled={actionLoading === `workflow-${w.id}`}
                          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 transition-colors"
                        >
                          {actionLoading === `workflow-${w.id}` ? "处理中" : "拒绝"}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {services.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                待审核服务
              </h2>
              <ul className="space-y-4">
                {services.map((s) => (
                  <li
                    key={s.id}
                    className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:border-gray-300 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-medium text-gray-900 truncate">
                          {s.name}
                        </h3>
                        <p className="text-sm text-gray-500 mt-0.5">
                          作者：{s.user?.nickname ?? "—"}
                        </p>
                        <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                          {truncate(s.description, 120)}
                        </p>
                        <p className="text-xs text-gray-400 mt-2">
                          {formatDate(s.createdAt)}
                          {s.price != null && (
                            <span className="ml-2">¥{s.price}</span>
                          )}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <button
                          onClick={() =>
                            handleAction("service", s.id, "approve")
                          }
                          disabled={actionLoading === `service-${s.id}`}
                          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                        >
                          {actionLoading === `service-${s.id}` ? "处理中" : "通过"}
                        </button>
                        <button
                          onClick={() =>
                            handleAction("service", s.id, "reject")
                          }
                          disabled={actionLoading === `service-${s.id}`}
                          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 transition-colors"
                        >
                          {actionLoading === `service-${s.id}` ? "处理中" : "拒绝"}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
