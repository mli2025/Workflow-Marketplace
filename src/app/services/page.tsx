"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
interface Service {
  id: string;
  name: string;
  description: string;
  price: number;
  authorType: string;
  user: { id: string; nickname: string } | null;
}

function plainTruncate(str: string, maxLen = 120) {
  if (!str) return "";
  const s = str.replace(/\n/g, " ").replace(/#{1,6}\s/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").trim();
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen) + "...";
}

export default function ServicesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const limit = 12;
  const [addingId, setAddingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const res = await fetch(`/api/services?page=${page}&limit=${limit}`);
      if (!res.ok) {
        setLoading(false);
        return;
      }
      const data = await res.json();
      if (!cancelled) {
        setServices(data.services || []);
        setTotal(data.total ?? 0);
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [page]);

  const handleAddToCart = async (serviceId: string) => {
    if (!user) {
      router.push("/login?redirect=/services");
      return;
    }
    setAddingId(serviceId);
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceId }),
    });
    setAddingId(null);
    if (res.status === 401) router.push("/login?redirect=/services");
  };

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50/50">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">服务</h1>
        <p className="mt-2 text-slate-500">浏览并添加所需服务到购物车，也可在工作流详情页中查看关联服务后加购。</p>

        {loading ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6">
                <div className="h-5 w-3/4 rounded bg-slate-200" />
                <div className="mt-3 h-4 w-full rounded bg-slate-100" />
                <div className="mt-3 h-4 w-1/2 rounded bg-slate-100" />
                <div className="mt-6 h-10 rounded-lg bg-slate-200" />
              </div>
            ))}
          </div>
        ) : services.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <p className="text-slate-500">暂无已上架服务</p>
            <Link href="/workflows" className="mt-4 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-700">
              去浏览工作流
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((s) => {
                const authorLabel = s.authorType === "OFFICIAL" ? "官方" : s.user?.nickname || "匿名";
                const isFree = s.price === 0;
                return (
                  <div
                    key={s.id}
                    className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
                  >
                    <h3 className="font-semibold text-slate-900">{s.name}</h3>
                    <span className="mt-1 inline-flex w-fit rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                      {authorLabel}
                    </span>
                    <p className="mt-3 line-clamp-3 text-sm text-slate-500">
                      {plainTruncate(s.description, 150)}
                    </p>
                    <p className="mt-3 text-lg font-medium text-indigo-600">
                      {isFree ? "免费" : `¥${s.price} 元`}
                    </p>
                    <div className="mt-auto pt-4">
                      <button
                        type="button"
                        onClick={() => handleAddToCart(s.id)}
                        disabled={addingId === s.id}
                        className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-60"
                      >
                        {addingId === s.id ? "添加中..." : "加入购物车"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  上一页
                </button>
                <span className="text-sm text-slate-500">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  下一页
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
