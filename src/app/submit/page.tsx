"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import Link from "next/link";
import MarkdownEditor from "@/components/MarkdownEditor";

type Tab = "workflow" | "service";

interface ServiceOption {
  id: string;
  name: string;
  price: number;
  status: string;
}

export default function SubmitPage() {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<Tab>("workflow");
  const [success, setSuccess] = useState(false);

  const [wfTitle, setWfTitle] = useState("");
  const [wfDescription, setWfDescription] = useState("");
  const [wfJsonPayload, setWfJsonPayload] = useState("");
  const [wfScreenshotUrls, setWfScreenshotUrls] = useState<string[]>([]);
  const [wfSubmitting, setWfSubmitting] = useState(false);
  const [wfUploading, setWfUploading] = useState(false);
  const [wfSelectedServices, setWfSelectedServices] = useState<ServiceOption[]>([]);

  const [availableServices, setAvailableServices] = useState<ServiceOption[]>([]);
  const [serviceQuery, setServiceQuery] = useState("");
  const [serviceSearching, setServiceSearching] = useState(false);
  const [showServiceDropdown, setShowServiceDropdown] = useState(false);

  const [svcName, setSvcName] = useState("");
  const [svcDescription, setSvcDescription] = useState("");
  const [svcPrice, setSvcPrice] = useState(0);
  const [svcConfigDoc, setSvcConfigDoc] = useState("");
  const [svcTarPath, setSvcTarPath] = useState("");
  const [svcSubmitting, setSvcSubmitting] = useState(false);
  const [svcUploading, setSvcUploading] = useState(false);

  const MAX_SCREENSHOTS = 5;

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
    if (tab === "workflow" && user) searchServices("");
  }, [tab, user, searchServices]);

  useEffect(() => {
    const t = setTimeout(() => { if (showServiceDropdown) searchServices(serviceQuery); }, 300);
    return () => clearTimeout(t);
  }, [serviceQuery, showServiceDropdown, searchServices]);

  const uploadFile = async (file: File, category: string): Promise<string | null> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("category", category);
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    if (!res.ok) return null;
    const data = await res.json();
    return data.url ?? data.path ?? null;
  };

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setWfUploading(true);
    const remaining = MAX_SCREENSHOTS - wfScreenshotUrls.length;
    for (let i = 0; i < Math.min(files.length, remaining); i++) {
      const url = await uploadFile(files[i], "screenshots");
      if (url) setWfScreenshotUrls((prev) => [...prev, url]);
    }
    setWfUploading(false);
    e.target.value = "";
  };

  const handleTarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSvcUploading(true);
    const url = await uploadFile(file, "services");
    if (url) setSvcTarPath(url);
    setSvcUploading(false);
    e.target.value = "";
  };

  const handleWorkflowSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWfSubmitting(true);
    try {
      const res = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: wfTitle,
          description: wfDescription,
          jsonPayload: wfJsonPayload,
          screenshotUrls: wfScreenshotUrls.length ? wfScreenshotUrls : undefined,
          serviceIds: wfSelectedServices.map((s) => s.id),
        }),
      });
      if (res.ok) {
        setSuccess(true);
        setWfTitle("");
        setWfDescription("");
        setWfJsonPayload("");
        setWfScreenshotUrls([]);
        setWfSelectedServices([]);
      }
    } finally {
      setWfSubmitting(false);
    }
  };

  const handleServiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSvcSubmitting(true);
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: svcName,
          description: svcDescription,
          price: svcPrice,
          configDoc: svcConfigDoc,
          tarPath: svcTarPath || undefined,
        }),
      });
      if (res.ok) {
        setSuccess(true);
        setSvcName("");
        setSvcDescription("");
        setSvcPrice(0);
        setSvcConfigDoc("");
        setSvcTarPath("");
      }
    } finally {
      setSvcSubmitting(false);
    }
  };

  const addService = (svc: ServiceOption) => {
    if (!wfSelectedServices.find((s) => s.id === svc.id)) {
      setWfSelectedServices((prev) => [...prev, svc]);
    }
    setShowServiceDropdown(false);
    setServiceQuery("");
  };

  const removeService = (id: string) => {
    setWfSelectedServices((prev) => prev.filter((s) => s.id !== id));
  };

  if (authLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <div className="animate-spin w-10 h-10 border-2 border-indigo-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-gray-600 mb-4">请先登录后再提交内容</p>
          <Link href="/login?redirect=/submit" className="inline-block bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-indigo-700">
            登录
          </Link>
        </div>
      </div>
    );
  }

  const filteredServices = availableServices.filter(
    (s) => !wfSelectedServices.find((sel) => sel.id === s.id)
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">提交内容</h1>

        {success && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm">
            已提交，等待审核
          </div>
        )}

        <div className="flex gap-1 p-1 bg-gray-100 rounded-lg mb-6">
          <button type="button" onClick={() => { setTab("workflow"); setSuccess(false); }}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${tab === "workflow" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"}`}>
            上传工作流
          </button>
          <button type="button" onClick={() => { setTab("service"); setSuccess(false); }}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${tab === "service" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"}`}>
            上传服务
          </button>
        </div>

        <p className="mb-4 text-sm text-gray-500">
          {tab === "workflow"
            ? "提示：如果工作流依赖自定义服务（如 OCR、QuickChart 等），请先在「上传服务」中提交服务，服务审核通过后可在此关联。"
            : "提示：服务提交后需审核通过，之后可被工作流关联引用。"}
        </p>

        {tab === "workflow" && (
          <form onSubmit={handleWorkflowSubmit} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">标题</label>
              <input type="text" value={wfTitle} onChange={(e) => setWfTitle(e.target.value)} required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">描述（支持 Markdown、可插入图片）</label>
              <MarkdownEditor value={wfDescription} onChange={setWfDescription} height={250} placeholder="工作流功能说明、使用场景、注意事项..." />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Arbore 工作流 JSON</label>
              <textarea value={wfJsonPayload} onChange={(e) => setWfJsonPayload(e.target.value)} required rows={8}
                placeholder='从 Arbore 编辑器中导出 JSON 粘贴到此处'
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">截图（最多 {MAX_SCREENSHOTS} 张）</label>
              {wfScreenshotUrls.length > 0 && (
                <div className="mb-3 flex gap-2 overflow-x-auto">
                  {wfScreenshotUrls.map((url, i) => (
                    <div key={i} className="relative flex-shrink-0">
                      <img src={url} alt={`截图 ${i + 1}`} className="h-20 w-32 rounded-lg border border-gray-200 object-cover" />
                      <button type="button" onClick={() => setWfScreenshotUrls((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white hover:bg-red-600">×</button>
                    </div>
                  ))}
                </div>
              )}
              {wfScreenshotUrls.length < MAX_SCREENSHOTS && (
                <input type="file" accept="image/*" multiple onChange={handleScreenshotUpload} disabled={wfUploading}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100" />
              )}
              <p className="mt-1 text-xs text-gray-500">{wfUploading ? "上传中..." : `已上传 ${wfScreenshotUrls.length}/${MAX_SCREENSHOTS} 张`}</p>
            </div>

            {/* 关联服务选择 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">关联服务（可选）</label>
              <p className="text-xs text-gray-500 mb-2">选择此工作流依赖的自定义服务，用户可从详情页直接购买或下载这些服务</p>

              {wfSelectedServices.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-2">
                  {wfSelectedServices.map((s) => (
                    <span key={s.id} className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-sm">
                      <span className="text-indigo-800 font-medium">{s.name}</span>
                      <span className="text-indigo-500 text-xs">{s.price === 0 ? "免费" : `¥${s.price}`}</span>
                      <button type="button" onClick={() => removeService(s.id)} className="ml-1 text-indigo-400 hover:text-red-500">×</button>
                    </span>
                  ))}
                </div>
              )}

              <div className="relative">
                <input type="text" value={serviceQuery}
                  onChange={(e) => setServiceQuery(e.target.value)}
                  onFocus={() => setShowServiceDropdown(true)}
                  placeholder="搜索服务名称..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
                {showServiceDropdown && (
                  <div className="absolute z-20 mt-1 w-full max-h-48 overflow-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                    {serviceSearching ? (
                      <div className="px-4 py-3 text-sm text-gray-500">搜索中...</div>
                    ) : filteredServices.length === 0 ? (
                      <div className="px-4 py-3 text-sm text-gray-500">无匹配服务，请先在「上传服务」中提交</div>
                    ) : (
                      filteredServices.map((s) => (
                        <button key={s.id} type="button" onClick={() => addService(s)}
                          className="w-full text-left px-4 py-2.5 text-sm hover:bg-indigo-50 transition-colors flex items-center justify-between">
                          <span className="font-medium text-gray-900">{s.name}</span>
                          <span className="flex items-center gap-2 text-xs">
                            {s.status === "PENDING" && <span className="text-amber-600">待审核</span>}
                            <span className="text-gray-500">{s.price === 0 ? "免费" : `¥${s.price}`}</span>
                          </span>
                        </button>
                      ))
                    )}
                    <button type="button" onClick={() => setShowServiceDropdown(false)}
                      className="w-full border-t border-gray-100 px-4 py-2 text-xs text-gray-400 hover:bg-gray-50">关闭</button>
                  </div>
                )}
              </div>
            </div>

            <button type="submit" disabled={wfSubmitting}
              className="w-full bg-indigo-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
              {wfSubmitting ? "提交中..." : "提交工作流"}
            </button>
          </form>
        )}

        {tab === "service" && (
          <form onSubmit={handleServiceSubmit} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">名称</label>
              <input type="text" value={svcName} onChange={(e) => setSvcName(e.target.value)} required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">描述（支持 Markdown、可插入图片）</label>
              <MarkdownEditor value={svcDescription} onChange={setSvcDescription} height={200} placeholder="服务功能说明、技术特点..." />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">价格</label>
              <div className="flex items-center gap-2">
                <input type="number" min={0} step={0.01} value={svcPrice || ""} onChange={(e) => setSvcPrice(parseFloat(e.target.value) || 0)}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
                <span className="text-sm text-gray-600 shrink-0">元（0 为免费）</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">配置文档（支持 Markdown、可插入图片）</label>
              <MarkdownEditor value={svcConfigDoc} onChange={setSvcConfigDoc} height={300} placeholder="端口配置、环境变量、内存要求、卷挂载说明..." />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">tar 文件</label>
              <input type="file" accept=".tar,.tar.gz,.tgz" onChange={handleTarUpload} disabled={svcUploading}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100" />
              {svcTarPath && <p className="mt-1 text-xs text-gray-500">已上传</p>}
              {svcUploading && <p className="mt-1 text-xs text-gray-500">上传中...</p>}
            </div>

            <button type="submit" disabled={svcSubmitting}
              className="w-full bg-indigo-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
              {svcSubmitting ? "提交中..." : "提交服务"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
