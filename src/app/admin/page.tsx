"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

interface Stats {
  pendingWorkflows: number;
  pendingServices: number;
  approvedWorkflows: number;
  approvedServices: number;
  rejectedWorkflows: number;
  rejectedServices: number;
  totalUsers: number;
  totalOrders: number;
}

export default function AdminDashboardPage() {
  const { user, loading } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    if (!user || user.role !== "ADMIN") return;
    fetch("/api/admin/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => data && setStats(data));
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full" />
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

  const cards = [
    { label: "待审核工作流", value: stats?.pendingWorkflows, color: "text-amber-600" },
    { label: "待审核服务", value: stats?.pendingServices, color: "text-amber-600" },
    { label: "已通过内容", value: stats ? stats.approvedWorkflows + stats.approvedServices : undefined, color: "text-green-600" },
    { label: "已拒绝内容", value: stats ? stats.rejectedWorkflows + stats.rejectedServices : undefined, color: "text-red-500" },
    { label: "注册用户数", value: stats?.totalUsers, color: "text-indigo-600" },
    { label: "订单总数", value: stats?.totalOrders, color: "text-indigo-600" },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">管理后台</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <p className="text-sm font-medium text-gray-500 mb-1">{c.label}</p>
            <p className={`text-2xl font-bold ${c.color}`}>
              {c.value !== undefined ? c.value : "--"}
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">快捷操作</h2>
        </div>
        <div className="p-6 flex flex-wrap gap-3">
          <Link
            href="/admin/review"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
          >
            审核管理
          </Link>
          <Link
            href="/admin/contributions"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-900 transition-colors"
          >
            全部贡献与数据
          </Link>
        </div>
      </div>
    </div>
  );
}
