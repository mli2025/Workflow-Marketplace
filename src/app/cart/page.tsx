"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";

type CartItem = {
  id: string;
  serviceId: string;
  service: { id: string; name: string; description: string; price: number } | null;
};

export default function CartPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [fetching, setFetching] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState("");
  const [removingIds, setRemovingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login?redirect=/cart");
      return;
    }
    if (!user) return;

    async function fetchCart() {
      setFetching(true);
      try {
        const res = await fetch("/api/cart");
        if (!res.ok) {
          if (res.status === 401) router.push("/login?redirect=/cart");
          return;
        }
        const data = await res.json();
        setCartItems(data.cartItems || []);
      } finally {
        setFetching(false);
      }
    }

    fetchCart();
  }, [user, loading, router]);

  const handleRemove = async (serviceId: string) => {
    setRemovingIds((prev) => new Set(prev).add(serviceId));
    try {
      const res = await fetch("/api/cart", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceId }),
      });
      if (res.ok) {
        setCartItems((prev) => prev.filter((i) => i.serviceId !== serviceId));
      }
    } finally {
      setRemovingIds((prev) => {
        const next = new Set(prev);
        next.delete(serviceId);
        return next;
      });
    }
  };

  const handleCheckout = async () => {
    if (cartItems.length === 0) return;
    setError("");
    setCheckingOut(true);
    try {
      const res = await fetch("/api/orders", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "结算失败");
        return;
      }
      router.push("/my/orders");
    } finally {
      setCheckingOut(false);
    }
  };

  const total = cartItems.reduce(
    (sum, item) => sum + (item.service?.price ?? 0),
    0
  );
  const validItems = cartItems.filter((i) => i.service);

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
        <h1 className="text-2xl font-bold text-gray-900 mb-8">购物车</h1>

        {cartItems.length === 0 ? (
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
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
            </div>
            <p className="text-gray-500 text-sm">购物车为空</p>
            <a
              href="/services"
              className="inline-block mt-4 text-sm text-indigo-600 hover:text-indigo-700 font-medium"
            >
              去选购服务
            </a>
          </div>
        ) : (
          <>
            <ul className="space-y-3 mb-8">
              {validItems.map((item) => (
                <li
                  key={item.id}
                  className="bg-white rounded-xl border border-gray-200 p-4 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900">{item.service?.name}</p>
                    {item.service?.description && (
                      <p className="text-sm text-gray-500 mt-0.5 line-clamp-2">
                        {item.service.description}
                      </p>
                    )}
                    <p className="text-sm text-indigo-600 font-medium mt-1">
                      ¥{item.service?.price.toFixed(2)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(item.serviceId)}
                    disabled={removingIds.has(item.serviceId)}
                    className="shrink-0 text-sm text-gray-500 hover:text-red-600 disabled:opacity-50"
                  >
                    {removingIds.has(item.serviceId) ? "移除中..." : "移除"}
                  </button>
                </li>
              ))}
            </ul>

            <div className="bg-white rounded-xl border border-gray-200 p-6">
              {error && (
                <div className="mb-4 text-sm text-red-600 bg-red-50 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}
              <div className="flex items-center justify-between mb-4">
                <span className="text-gray-600">合计</span>
                <span className="text-xl font-bold text-gray-900">
                  ¥{total.toFixed(2)}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCheckout}
                disabled={checkingOut || validItems.length === 0}
                className="w-full bg-indigo-600 text-white py-3 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {checkingOut ? "结算中..." : "去结算"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
