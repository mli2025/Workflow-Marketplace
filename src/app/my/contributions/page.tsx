"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

type Status = "PENDING" | "APPROVED" | "REJECTED" | "ARCHIVED";

interface Workflow {
  id: string;
  title: string;
  status: Status;
  viewCount: number;
  favoriteCount: number;
  createdAt: string;
}

interface Service {
  id: string;
  name: string;
  price: number;
  status: Status;
  viewCount: number;
  favoriteCount: number;
  purchaseCount: number;
  createdAt: string;
}

const statusConfig: Record<Status, { label: string; style: string }> = {
  PENDING: { label: "待审核", style: "bg-amber-100 text-amber-800 border-amber-200" },
  APPROVED: { label: "已通过", style: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  REJECTED: { label: "已拒绝", style: "bg-red-100 text-red-800 border-red-200" },
  ARCHIVED: { label: "已下架", style: "bg-slate-100 text-slate-600 border-slate-200" },
};

function StatusBadge({ status }: { status: Status }) {
  const c = statusConfig[status];
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${c.style}`}>
      {c.label}
    </span>
  );
}

export default function MyContributionsPage() {
  const { user, loading: authLoading } = useAuth();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/my/contributions");
      if (res.ok) {
        const json = await res.json();
        setWorkflows(json.workflows ?? []);
        setServices(json.services ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) fetchData();
  }, [user, fetchData]);

  const handleAction = async (
    type: "workflow" | "service",
    id: string,
    action: "archive" | "relist"
  ) => {
    setActing(id);
    const url = type === "workflow" ? `/api/workflows/${id}` : `/api/services/${id}`;
    const res = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setActing(null);
    if (res.ok) fetchData();
  };

  if (authLoading || (user && loading)) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <div className="animate-spin w-10 h-10 border-2 border-indigo-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-gray-600 mb-4">请先登录查看您的贡献</p>
          <Link href="/login?redirect=/my/contributions" className="inline-block bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-indigo-700">
            登录
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <h1 className="text-2xl font-bold text-gray-900">我的贡献</h1>
          <Link href="/submit" className="inline-flex items-center justify-center bg-indigo-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
            提交新内容
          </Link>
        </div>

        <section className="mb-12">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">我的工作流</h2>
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            {workflows.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-gray-500 mb-4">您还没有提交任何工作流</p>
                <Link href="/submit" className="text-indigo-600 hover:text-indigo-700 text-sm font-medium">去提交工作流</Link>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {workflows.map((w) => (
                  <li key={w.id} className="p-4 hover:bg-gray-50/50 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 truncate">{w.title}</p>
                        <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                          <span>浏览 {w.viewCount}</span>
                          <span>收藏 {w.favoriteCount}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        <StatusBadge status={w.status} />
                        <Link
                          href={`/my/edit/workflow/${w.id}`}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                          编辑
                        </Link>
                        {w.status !== "ARCHIVED" && w.status !== "PENDING" && (
                          <button
                            onClick={() => handleAction("workflow", w.id, "archive")}
                            disabled={acting === w.id}
                            className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
                          >
                            下架
                          </button>
                        )}
                        {w.status === "ARCHIVED" && (
                          <button
                            onClick={() => handleAction("workflow", w.id, "relist")}
                            disabled={acting === w.id}
                            className="rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 disabled:opacity-50 transition-colors"
                          >
                            重新上架
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">我的服务</h2>
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            {services.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-gray-500 mb-4">您还没有提交任何服务</p>
                <Link href="/submit" className="text-indigo-600 hover:text-indigo-700 text-sm font-medium">去提交服务</Link>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {services.map((s) => (
                  <li key={s.id} className="p-4 hover:bg-gray-50/50 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 truncate">{s.name}</p>
                        <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                          <span>浏览 {s.viewCount}</span>
                          <span>收藏 {s.favoriteCount}</span>
                          <span>购买 {s.purchaseCount}</span>
                          <span>{s.price === 0 ? "免费" : `¥${s.price}`}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        <StatusBadge status={s.status} />
                        <Link
                          href={`/my/edit/service/${s.id}`}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                          编辑
                        </Link>
                        {s.status !== "ARCHIVED" && s.status !== "PENDING" && (
                          <button
                            onClick={() => handleAction("service", s.id, "archive")}
                            disabled={acting === s.id}
                            className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
                          >
                            下架
                          </button>
                        )}
                        {s.status === "ARCHIVED" && (
                          <button
                            onClick={() => handleAction("service", s.id, "relist")}
                            disabled={acting === s.id}
                            className="rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 disabled:opacity-50 transition-colors"
                          >
                            重新上架
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
