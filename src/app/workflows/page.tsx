"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface Workflow {
  id: string;
  title: string;
  description: string;
  authorType: string;
  user: { nickname: string } | null;
  services: { service: { id: string; name: string; price: number } }[];
  screenshotUrls: string[];
}

function truncate(str: string, maxLen = 100) {
  const s = str.split("\n").join(" ").trim();
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen) + "...";
}

function WorkflowCard({ w }: { w: Workflow }) {
  const authorLabel = w.authorType === "OFFICIAL" ? "官方" : w.user?.nickname || "匿名";
  return (
    <Link
      href={`/workflows/${w.id}`}
      className="group block rounded-2xl border border-slate-200/80 bg-white p-0 shadow-sm transition-all duration-300 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/5"
    >
      <div className="aspect-video w-full overflow-hidden rounded-t-2xl bg-slate-100">
        {w.screenshotUrls?.[0] ? (
          <img
            src={w.screenshotUrls[0]}
            alt=""
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-400">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-12 w-12"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z"
              />
            </svg>
          </div>
        )}
      </div>
      <div className="p-5">
        <h3 className="font-semibold text-slate-900 line-clamp-2 group-hover:text-indigo-600">
          {w.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-slate-500">
          {truncate(w.description)}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
              w.authorType === "OFFICIAL"
                ? "bg-indigo-100 text-indigo-700"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {authorLabel}
          </span>
          {w.services?.slice(0, 3).map(({ service }) => (
            <span
              key={service.id}
              className="rounded-md bg-slate-50 px-2 py-0.5 text-xs text-slate-600"
            >
              {service.name} · ¥{service.price}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const limit = 12;

  useEffect(() => {
    setLoading(true);
    fetch(`/api/workflows?page=${page}&limit=${limit}`)
      .then((r) => r.json())
      .then((data) => {
        setWorkflows(data.workflows || []);
        setTotal(data.total ?? 0);
      })
      .catch(() => setWorkflows([]))
      .finally(() => setLoading(false));
  }, [page]);

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="min-h-screen bg-slate-50/50">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <h1 className="text-3xl font-bold text-slate-900">工作流</h1>
        <p className="mt-1 text-slate-500">浏览并探索工作流模板</p>

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-400 shadow-sm">
            <input
              type="search"
              placeholder="搜索工作流..."
              className="w-full bg-transparent text-slate-900 outline-none placeholder:text-slate-400"
              disabled
            />
          </div>
          <div className="flex gap-2">
            <select
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-700 shadow-sm"
              disabled
            >
              <option>筛选</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-72 animate-pulse rounded-2xl bg-slate-200"
              />
            ))}
          </div>
        ) : workflows.length === 0 ? (
          <p className="mt-12 py-12 text-center text-slate-500">
            暂无工作流，敬请期待
          </p>
        ) : (
          <>
            <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {workflows.map((w) => (
                <WorkflowCard key={w.id} w={w} />
              ))}
            </div>

            <nav
              className="mt-12 flex items-center justify-center gap-4"
              aria-label="分页"
            >
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 font-medium text-slate-700 transition-colors disabled:cursor-not-allowed disabled:opacity-50 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
              >
                上一页
              </button>
              <span className="text-sm text-slate-600">
                第 {page} / {totalPages} 页，共 {total} 条
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 font-medium text-slate-700 transition-colors disabled:cursor-not-allowed disabled:opacity-50 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
              >
                下一页
              </button>
            </nav>
          </>
        )}
      </div>
    </div>
  );
}
