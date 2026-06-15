"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Favorite = { id: string; targetType: "WORKFLOW" | "SERVICE"; targetId: string };
type Workflow = { id: string; title: string };
type Service = { id: string; name: string };

export default function FavoritesPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [workflowMap, setWorkflowMap] = useState<Record<string, Workflow>>({});
  const [serviceMap, setServiceMap] = useState<Record<string, Service>>({});
  const [fetching, setFetching] = useState(true);
  const [unfavIds, setUnfavIds] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<"WORKFLOW" | "SERVICE">("WORKFLOW");

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login?redirect=/favorites");
      return;
    }
    if (!user) return;

    async function fetchAll() {
      setFetching(true);
      try {
        const [favRes, wfRes, svcRes] = await Promise.all([
          fetch("/api/favorites"),
          fetch("/api/workflows?limit=50"),
          fetch("/api/services?limit=50"),
        ]);

        if (!favRes.ok) {
          if (favRes.status === 401) router.push("/login?redirect=/favorites");
          return;
        }

        const favData = await favRes.json();
        const wfData = await wfRes.json();
        const svcData = await svcRes.json();

        setFavorites(favData.favorites || []);

        const wMap: Record<string, Workflow> = {};
        (wfData.workflows || []).forEach((w: Workflow) => {
          wMap[w.id] = w;
        });
        setWorkflowMap(wMap);

        const sMap: Record<string, Service> = {};
        (svcData.services || []).forEach((s: Service) => {
          sMap[s.id] = s;
        });
        setServiceMap(sMap);
      } finally {
        setFetching(false);
      }
    }

    fetchAll();
  }, [user, loading, router]);

  const handleUnfavorite = async (fav: Favorite) => {
    setUnfavIds((prev) => new Set(prev).add(fav.id));
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType: fav.targetType, targetId: fav.targetId }),
      });
      if (res.ok) {
        setFavorites((prev) => prev.filter((f) => f.id !== fav.id));
      }
    } finally {
      setUnfavIds((prev) => {
        const next = new Set(prev);
        next.delete(fav.id);
        return next;
      });
    }
  };

  const workflowFavs = favorites.filter((f) => f.targetType === "WORKFLOW");
  const serviceFavs = favorites.filter((f) => f.targetType === "SERVICE");
  const list = activeTab === "WORKFLOW" ? workflowFavs : serviceFavs;

  const getName = (fav: Favorite) => {
    if (fav.targetType === "WORKFLOW") {
      return workflowMap[fav.targetId]?.title ?? `工作流 #${fav.targetId.slice(0, 8)}`;
    }
    return serviceMap[fav.targetId]?.name ?? `服务 #${fav.targetId.slice(0, 8)}`;
  };

  const getHref = (fav: Favorite) => {
    if (fav.targetType === "WORKFLOW") return `/workflows/${fav.targetId}`;
    return `/services/${fav.targetId}`;
  };

  if (loading || fetching) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-8">我的收藏</h1>

        <div className="flex gap-1 p-1 bg-gray-100 rounded-lg mb-6">
          <button
            type="button"
            onClick={() => setActiveTab("WORKFLOW")}
            className={`flex-1 py-2.5 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === "WORKFLOW"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            工作流
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("SERVICE")}
            className={`flex-1 py-2.5 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === "SERVICE"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            服务
          </button>
        </div>

        {list.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
              <svg
                className="w-8 h-8 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                />
              </svg>
            </div>
            <p className="text-gray-500 text-sm">
              {activeTab === "WORKFLOW" ? "暂无收藏的工作流" : "暂无收藏的服务"}
            </p>
            <Link
              href={activeTab === "WORKFLOW" ? "/workflows" : "/services"}
              className="inline-block mt-4 text-sm text-indigo-600 hover:text-indigo-700 font-medium"
            >
              去浏览{activeTab === "WORKFLOW" ? "工作流" : "服务"}
            </Link>
          </div>
        ) : (
          <ul className="space-y-2">
            {list.map((fav) => (
              <li
                key={fav.id}
                className="bg-white rounded-xl border border-gray-200 px-4 py-3 flex items-center justify-between gap-3 hover:border-gray-300 transition-colors"
              >
                <Link
                  href={getHref(fav)}
                  className="flex-1 min-w-0 text-gray-900 font-medium truncate hover:text-indigo-600"
                >
                  {getName(fav)}
                </Link>
                <button
                  type="button"
                  onClick={() => handleUnfavorite(fav)}
                  disabled={unfavIds.has(fav.id)}
                  className="shrink-0 text-sm text-gray-500 hover:text-red-600 disabled:opacity-50"
                >
                  {unfavIds.has(fav.id) ? "取消中..." : "取消收藏"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
