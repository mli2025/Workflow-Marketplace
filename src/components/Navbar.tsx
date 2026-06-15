"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center gap-8">
            <Link href="/" className="text-xl font-bold text-indigo-600">
              Workflow Marketplace
            </Link>
            <div className="hidden md:flex items-center gap-6">
              <Link href="/workflows" className="text-gray-600 hover:text-gray-900 text-sm font-medium">
                工作流
              </Link>
              <Link href="/community" className="text-gray-600 hover:text-gray-900 text-sm font-medium">
                社区
              </Link>
              <Link href="/submit" className="text-gray-600 hover:text-gray-900 text-sm font-medium">
                提交
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {loading ? (
              <div className="w-20 h-8 bg-gray-100 rounded animate-pulse" />
            ) : user ? (
              <>
                <Link href="/favorites" className="text-gray-600 hover:text-gray-900 text-sm">
                  收藏
                </Link>
                <Link href="/cart" className="text-gray-600 hover:text-gray-900 text-sm">
                  购物车
                </Link>
                <Link href="/my/contributions" className="text-gray-600 hover:text-gray-900 text-sm">
                  我的贡献
                </Link>
                <Link href="/my/orders" className="text-gray-600 hover:text-gray-900 text-sm">
                  订单
                </Link>
                {user.role === "ADMIN" && (
                  <Link href="/admin" className="text-orange-600 hover:text-orange-700 text-sm font-medium">
                    管理后台
                  </Link>
                )}
                <span className="text-sm text-gray-500">{user.nickname}</span>
                <button
                  onClick={handleLogout}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  登出
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm text-gray-600 hover:text-gray-900"
                >
                  登录
                </Link>
                <Link
                  href="/register"
                  className="text-sm bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
                >
                  注册
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
