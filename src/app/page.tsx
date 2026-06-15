"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface WorkflowItem {
  id: string;
  title: string;
  description: string;
  authorType: string;
  user: { nickname: string } | null;
  services: { service: { id: string; name: string; price: number } }[];
  screenshotUrls: string[];
}

function truncate(str: string) {
  if (!str) return "";
  const s = str.replace(/\n/g, " ").replace(/#{1,6}\s/g, "").trim();
  return s.length > 120 ? s.slice(0, 120) + "..." : s;
}

function WorkflowCard({ w }: { w: WorkflowItem }) {
  const authorLabel = w.authorType === "OFFICIAL" ? "官方" : w.user?.nickname || "匿名";
  return (
    <Link
      href={`/workflows/${w.id}`}
      className="group block rounded-2xl border border-slate-200/80 bg-white p-0 shadow-sm transition-all duration-300 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/5"
    >
      <div className="aspect-video w-full overflow-hidden rounded-t-2xl bg-slate-100">
        {w.screenshotUrls?.[0] ? (
          <img src={w.screenshotUrls[0]} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-400">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
            </svg>
          </div>
        )}
      </div>
      <div className="p-5">
        <h3 className="font-semibold text-slate-900 line-clamp-2 group-hover:text-indigo-600">{w.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm text-slate-500">{truncate(w.description)}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${w.authorType === "OFFICIAL" ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-600"}`}>
            {authorLabel}
          </span>
          {w.services?.slice(0, 3).map(({ service }) => (
            <span key={service.id} className="rounded-md bg-slate-50 px-2 py-0.5 text-xs text-slate-600">
              {service.name} · ¥{service.price}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}

export default function Home() {
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/workflows?limit=6&page=1")
      .then((r) => (r.ok ? r.json() : { workflows: [] }))
      .then((data) => setWorkflows(data.workflows || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-6 py-24 text-white md:py-32">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(99,102,241,0.25),transparent)]" />
        <div className="relative mx-auto max-w-4xl text-center">
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">Workflow Marketplace</h1>
          <p className="mt-6 max-w-2xl mx-auto text-lg text-slate-300 leading-relaxed">
            发现、分享、部署 Arbore 工作流。从自动化脚本到完整业务流程，一站式获取经过验证的工作流模板与关联服务。
          </p>
          <Link href="/workflows" className="mt-10 inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-8 py-4 font-semibold text-white shadow-lg shadow-indigo-500/30 transition-all hover:bg-indigo-400 hover:shadow-indigo-500/40">
            浏览工作流
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-2xl font-bold text-slate-900">最新工作流</h2>
        <p className="mt-1 text-slate-500">最近上线的精选工作流</p>
        {loading ? (
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse rounded-2xl border border-slate-200 bg-white">
                <div className="aspect-video rounded-t-2xl bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-5 w-3/4 rounded bg-slate-200" />
                  <div className="h-4 w-full rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {workflows.length === 0 ? (
              <p className="col-span-full py-12 text-center text-slate-500">暂无工作流，敬请期待</p>
            ) : (
              workflows.map((w) => <WorkflowCard key={w.id} w={w} />)
            )}
          </div>
        )}
        {workflows.length > 0 && (
          <div className="mt-12 text-center">
            <Link href="/workflows" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-6 py-3 font-medium text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700">
              查看全部
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
