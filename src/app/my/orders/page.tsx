"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";

type OrderItem = {
  id: string;
  price: number;
  service: { id: string; name: string; description: string };
};

type Order = {
  id: string;
  total: number;
  status: string;
  createdAt: string;
  items: OrderItem[];
};

export default function MyOrdersPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login?redirect=/my/orders");
      return;
    }
    if (!user) return;

    async function fetchOrders() {
      setFetching(true);
      try {
        const res = await fetch("/api/orders");
        if (!res.ok) {
          if (res.status === 401) router.push("/login?redirect=/my/orders");
          return;
        }
        const data = await res.json();
        setOrders(data.orders || []);
      } finally {
        setFetching(false);
      }
    }

    fetchOrders();
  }, [user, loading, router]);

  const statusLabel: Record<string, string> = {
    PENDING: "待处理",
    COMPLETED: "已完成",
    CANCELLED: "已取消",
  };

  const formatDate = (s: string) => {
    const d = new Date(s);
    return d.toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const statusBadgeClass: Record<string, string> = {
    PENDING: "bg-amber-100 text-amber-800",
    COMPLETED: "bg-emerald-100 text-emerald-800",
    CANCELLED: "bg-gray-100 text-gray-600",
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
        <h1 className="text-2xl font-bold text-gray-900 mb-8">我的订单</h1>

        {orders.length === 0 ? (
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
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
            </div>
            <p className="text-gray-500 text-sm">暂无订单</p>
            <a
              href="/cart"
              className="inline-block mt-4 text-sm text-indigo-600 hover:text-indigo-700 font-medium"
            >
              去购物车结算
            </a>
          </div>
        ) : (
          <ul className="space-y-4">
            {orders.map((order) => (
              <li
                key={order.id}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-sm font-mono text-gray-500 truncate">
                      {order.id}
                    </span>
                    <span
                      className={`shrink-0 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        statusBadgeClass[order.status] ?? "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {statusLabel[order.status] ?? order.status}
                    </span>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="text-sm text-gray-500">
                      {formatDate(order.createdAt)}
                    </span>
                    <p className="text-lg font-bold text-gray-900 mt-0.5">
                      ¥{order.total.toFixed(2)}
                    </p>
                  </div>
                </div>
                <ul className="px-4 py-3 space-y-2">
                  {order.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-4 text-sm"
                    >
                      <span className="text-gray-900 font-medium truncate">
                        {item.service.name}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-gray-500">
                          ¥{item.price.toFixed(2)}
                        </span>
                        {order.status === "COMPLETED" && item.price > 0 && (
                          <a
                            href={`/api/services/${item.service.id}/download`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-600 hover:text-indigo-700 font-medium"
                          >
                            下载
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
