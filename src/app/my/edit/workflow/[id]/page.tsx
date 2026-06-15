"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import MarkdownEditor from "@/components/MarkdownEditor";

const MAX_SCREENSHOTS = 5;

interface ServiceOption {
  id: string;
  name: string;
  price: number;
  status: string;
}

export default function EditWorkflowPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [jsonPayload, setJsonPayload] = useState("");
  const [screenshotUrls, setScreenshotUrls] = useState<string[]>([]);
  const [currentStatus, setCurrentStatus] = useState("");

  const [selectedServices, setSelectedServices] = useState<ServiceOption[]>([]);
  const [availableServices, setAvailableServices] = useState<ServiceOption[]>([]);
  const [serviceQuery, setServiceQuery] = useState("");
  const [serviceSearching, setServiceSearching] = useState(false);
  const [showServiceDropdown, setShowServiceDropdown] = useState(false);

  const searchServices = useCallback(async (q: string) => {
    setServiceSearching(true);
    const res = await fetch(`/api/services/search?q=${encodeURIComponent(q)}`);
    if (res.ok) {
      const data = await res.json();
      setAvailableServices(data.services || []);
    }
    setServiceSearching(false);
  }, []);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const res = await fetch(`/api/workflows/${id}/edit`);
      if (res.ok) {
        const { workflow } = await res.json();
        setTitle(workflow.title);
        setDescription(workflow.description);
        setJsonPayload(workflow.jsonPayload);
        setScreenshotUrls(workflow.screenshotUrls || []);
        setCurrentStatus(workflow.status);
        if (workflow.serviceIds?.length) {
          const svcRes = await fetch("/api/services/search?q=");
          if (svcRes.ok) {
            const svcData = await svcRes.json();
            const all: ServiceOption[] = svcData.services || [];
            const selected = all.filter((s: ServiceOption) => workflow.serviceIds.includes(s.id));
            setSelectedServices(selected);
            setAvailableServices(all);
          }
        } else {
          searchServices("");
        }
      } else {
        setError("无法加载工作流数据");
      }
      setLoading(false);
    })();
  }, [user, id, searchServices]);

  useEffect(() => {
    const t = setTimeout(() => { if (showServiceDropdown) searchServices(serviceQuery); }, 300);
    return () => clearTimeout(t);
  }, [serviceQuery, showServiceDropdown, searchServices]);

  const uploadFile = async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("category", "screenshots");
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    if (!res.ok) return null;
    const data = await res.json();
    return data.url ?? data.path ?? null;
  };

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setUploading(true);
    const remaining = MAX_SCREENSHOTS - screenshotUrls.length;
    for (let i = 0; i < Math.min(files.length, remaining); i++) {
      const url = await uploadFile(files[i]);
      if (url) setScreenshotUrls((prev) => [...prev, url]);
    }
    setUploading(false);
    e.target.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess(false);
    const res = await fetch(`/api/workflows/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title, description, jsonPayload, screenshotUrls,
        serviceIds: selectedServices.map((s) => s.id),
      }),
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

  const filteredServices = availableServices.filter(
    (s) => !selectedServices.find((sel) => sel.id === s.id)
  );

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
          <h1 className="text-2xl font-bold text-gray-900">编辑工作流</h1>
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
            <label className="block text-sm font-medium text-gray-700 mb-1">标题</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述（支持 Markdown、可插入图片）</label>
            <MarkdownEditor value={description} onChange={setDescription} height={250} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Arbore 工作流 JSON</label>
            <textarea value={jsonPayload} onChange={(e) => setJsonPayload(e.target.value)} required rows={8}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">截图（最多 {MAX_SCREENSHOTS} 张）</label>
            {screenshotUrls.length > 0 && (
              <div className="mb-3 flex gap-2 overflow-x-auto">
                {screenshotUrls.map((url, i) => (
                  <div key={i} className="relative flex-shrink-0">
                    <img src={url} alt={`截图 ${i + 1}`} className="h-20 w-32 rounded-lg border border-gray-200 object-cover" />
                    <button type="button" onClick={() => setScreenshotUrls((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white hover:bg-red-600">×</button>
                  </div>
                ))}
              </div>
            )}
            {screenshotUrls.length < MAX_SCREENSHOTS && (
              <input type="file" accept="image/*" multiple onChange={handleScreenshotUpload} disabled={uploading}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100" />
            )}
            <p className="mt-1 text-xs text-gray-500">{uploading ? "上传中..." : `已上传 ${screenshotUrls.length}/${MAX_SCREENSHOTS} 张`}</p>
          </div>

          {/* 关联服务 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">关联服务</label>
            {selectedServices.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {selectedServices.map((s) => (
                  <span key={s.id} className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-sm">
                    <span className="text-indigo-800 font-medium">{s.name}</span>
                    <span className="text-indigo-500 text-xs">{s.price === 0 ? "免费" : `¥${s.price}`}</span>
                    <button type="button" onClick={() => setSelectedServices((prev) => prev.filter((x) => x.id !== s.id))} className="ml-1 text-indigo-400 hover:text-red-500">×</button>
                  </span>
                ))}
              </div>
            )}
            <div className="relative">
              <input type="text" value={serviceQuery} onChange={(e) => setServiceQuery(e.target.value)}
                onFocus={() => setShowServiceDropdown(true)} placeholder="搜索服务名称..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
              {showServiceDropdown && (
                <div className="absolute z-20 mt-1 w-full max-h-48 overflow-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                  {serviceSearching ? (
                    <div className="px-4 py-3 text-sm text-gray-500">搜索中...</div>
                  ) : filteredServices.length === 0 ? (
                    <div className="px-4 py-3 text-sm text-gray-500">无匹配服务</div>
                  ) : (
                    filteredServices.map((s) => (
                      <button key={s.id} type="button" onClick={() => { setSelectedServices((p) => [...p, s]); setShowServiceDropdown(false); setServiceQuery(""); }}
                        className="w-full text-left px-4 py-2.5 text-sm hover:bg-indigo-50 transition-colors flex items-center justify-between">
                        <span className="font-medium text-gray-900">{s.name}</span>
                        <span className="text-xs text-gray-500">{s.price === 0 ? "免费" : `¥${s.price}`}</span>
                      </button>
                    ))
                  )}
                  <button type="button" onClick={() => setShowServiceDropdown(false)} className="w-full border-t border-gray-100 px-4 py-2 text-xs text-gray-400 hover:bg-gray-50">关闭</button>
                </div>
              )}
            </div>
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
