"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import MarkdownEditor from "@/components/MarkdownEditor";

export default function EditServicePage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState(0);
  const [configDoc, setConfigDoc] = useState("");
  const [tarPath, setTarPath] = useState("");
  const [currentStatus, setCurrentStatus] = useState("");

  useEffect(() => {
    if (!user) return;
    (async () => {
      const res = await fetch(`/api/services/${id}/edit`);
      if (res.ok) {
        const { service } = await res.json();
        setName(service.name);
        setDescription(service.description);
        setPrice(service.price);
        setConfigDoc(service.configDoc);
        setTarPath(service.tarPath || "");
        setCurrentStatus(service.status);
      } else {
        setError("无法加载服务数据");
      }
      setLoading(false);
    })();
  }, [user, id]);

  const handleTarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("category", "services");
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    if (res.ok) {
      const data = await res.json();
      setTarPath(data.url ?? data.path ?? "");
    }
    setUploading(false);
    e.target.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess(false);
    const res = await fetch(`/api/services/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description, price, configDoc, tarPath: tarPath || undefined }),
    });
    setSaving(false);
    if (res.ok) {
      setSuccess(true);
      setCurrentStatus("PENDING");
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "保存失败");
    }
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
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <p className="text-gray-600">请先<Link href="/login" className="text-indigo-600 underline">登录</Link></p>
      </div>
    );
  }

  const statusMap: Record<string, { label: string; color: string }> = {
    APPROVED: { label: "已通过", color: "text-emerald-600" },
    PENDING: { label: "待审核", color: "text-amber-600" },
    ARCHIVED: { label: "已下架", color: "text-slate-600" },
    REJECTED: { label: "已拒绝", color: "text-red-600" },
  };
  const st = statusMap[currentStatus] || { label: currentStatus, color: "text-gray-600" };

  return (
    <div className="min-h-[calc(100vh-4rem)] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => router.push("/my/contributions")} className="text-gray-500 hover:text-gray-700">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <h1 className="text-2xl font-bold text-gray-900">编辑服务</h1>
        </div>

        {success && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-sm">
            已保存，内容已重新进入审核流程，审核通过后将重新上线。
          </div>
        )}
        {error && <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-800 text-sm">{error}</div>}

        {currentStatus && (
          <div className="mb-4 text-sm text-gray-500">当前状态：<span className={`ml-1 font-medium ${st.color}`}>{st.label}</span></div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">名称</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述（支持 Markdown、可插入图片）</label>
            <MarkdownEditor value={description} onChange={setDescription} height={200} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">价格</label>
            <div className="flex items-center gap-2">
              <input type="number" min={0} step={0.01} value={price || ""} onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
              <span className="text-sm text-gray-600 shrink-0">元（0 为免费）</span>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">配置文档（支持 Markdown、可插入图片）</label>
            <MarkdownEditor value={configDoc} onChange={setConfigDoc} height={300} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">tar 文件</label>
            {tarPath && <p className="mb-2 text-xs text-gray-500">当前文件：{tarPath.split("/").pop()}</p>}
            <input type="file" accept=".tar,.tar.gz,.tgz" onChange={handleTarUpload} disabled={uploading}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100" />
            {uploading && <p className="mt-1 text-xs text-gray-500">上传中...</p>}
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={saving}
              className="flex-1 bg-indigo-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
              {saving ? "保存中..." : "保存并提交审核"}
            </button>
            <button type="button" onClick={() => router.push("/my/contributions")}
              className="px-6 py-2.5 rounded-lg text-sm font-medium border border-gray-300 text-gray-700 hover:bg-gray-50">取消</button>
          </div>
        </form>
      </div>
    </div>
  );
}
