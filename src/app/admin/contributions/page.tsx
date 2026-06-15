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
  authorType: string;
  user: { id: string; nickname: string } | null;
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
  authorType: string;
  user: { id: string; nickname: string } | null;
}

const statusLabel: Record<Status, string> = {
  PENDING: "待审核",
  APPROVED: "已通过",
  REJECTED: "已拒绝",
  ARCHIVED: "已下架",
};
const statusColor: Record<Status, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
  ARCHIVED: "bg-slate-100 text-slate-600",
};

export default function AdminContributionsPage() {
  const { user, loading: authLoading } = useAuth();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"workflow" | "service">("workflow");
  const [acting, setActing] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    const r = await fetch("/api/admin/contributions");
    if (r.ok) {
      const data = await r.json();
      setWorkflows(data.workflows);
      setServices(data.services);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (user && user.role === "ADMIN") fetchData();
    else setLoading(false);
  }, [user, fetchData]);

  const handleArchive = async (type: "workflow" | "service", id: string) => {
    setActing(id);
    const res = await fetch("/api/admin/review", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, id, action: "archive" }),
    });
    setActing(null);
    if (res.ok) fetchData();
  };

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-gray-600 mb-4">仅管理员可访问此页面</p>
        <Link href="/" className="text-indigo-600 hover:text-indigo-700 font-medium">返回首页</Link>
      </div>
    );
  }

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString("zh-CN", {
        year: "numeric", month: "short", day: "numeric",
      });
    } catch { return dateStr; }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">全部贡献与数据</h1>
        <Link href="/admin" className="text-sm text-indigo-600 hover:text-indigo-700">返回管理后台</Link>
      </div>

      <div className="flex gap-2 mb-6">
        <button type="button" onClick={() => setTab("workflow")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === "workflow" ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>
          工作流 ({workflows.length})
        </button>
        <button type="button" onClick={() => setTab("service")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === "service" ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>
          服务 ({services.length})
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full" />
        </div>
      ) : tab === "workflow" ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          {workflows.length === 0 ? (
            <div className="p-8 text-center text-gray-500">暂无工作流</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/50">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">标题</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">提供者</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">状态</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">浏览</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">收藏</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">日期</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {workflows.map((w) => (
                    <tr key={w.id} className="hover:bg-gray-50/50">
                      <td className="px-4 py-3 font-medium text-gray-900 max-w-[200px] truncate">{w.title}</td>
                      <td className="px-4 py-3 text-gray-600">
                        {w.authorType === "OFFICIAL" ? "官方" : w.user?.nickname ?? "未知"}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${statusColor[w.status]}`}>
                          {statusLabel[w.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-gray-600">{w.viewCount}</td>
                      <td className="px-4 py-3 text-center text-gray-600">{w.favoriteCount}</td>
                      <td className="px-4 py-3 text-gray-500">{formatDate(w.createdAt)}</td>
                      <td className="px-4 py-3 text-center">
                        {w.status === "APPROVED" && (
                          <button onClick={() => handleArchive("workflow", w.id)} disabled={acting === w.id}
                            className="text-xs text-red-600 hover:text-red-700 font-medium disabled:opacity-50">
                            {acting === w.id ? "处理中..." : "强制下架"}
                          </button>
                        )}
                        {w.status === "ARCHIVED" && (
                          <span className="text-xs text-gray-400">已下架</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          {services.length === 0 ? (
            <div className="p-8 text-center text-gray-500">暂无服务</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/50">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">名称</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">提供者</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">价格</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">状态</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">浏览</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">收藏</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">购买</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">日期</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {services.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50/50">
                      <td className="px-4 py-3 font-medium text-gray-900 max-w-[200px] truncate">{s.name}</td>
                      <td className="px-4 py-3 text-gray-600">
                        {s.authorType === "OFFICIAL" ? "官方" : s.user?.nickname ?? "未知"}
                      </td>
                      <td className="px-4 py-3 text-center text-gray-600">{s.price === 0 ? "免费" : `¥${s.price}`}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${statusColor[s.status]}`}>
                          {statusLabel[s.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-gray-600">{s.viewCount}</td>
                      <td className="px-4 py-3 text-center text-gray-600">{s.favoriteCount}</td>
                      <td className="px-4 py-3 text-center text-gray-600">{s.purchaseCount}</td>
                      <td className="px-4 py-3 text-gray-500">{formatDate(s.createdAt)}</td>
                      <td className="px-4 py-3 text-center">
                        {s.status === "APPROVED" && (
                          <button onClick={() => handleArchive("service", s.id)} disabled={acting === s.id}
                            className="text-xs text-red-600 hover:text-red-700 font-medium disabled:opacity-50">
                            {acting === s.id ? "处理中..." : "强制下架"}
                          </button>
                        )}
                        {s.status === "ARCHIVED" && (
                          <span className="text-xs text-gray-400">已下架</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
