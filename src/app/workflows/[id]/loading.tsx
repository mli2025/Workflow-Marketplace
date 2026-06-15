export default function WorkflowDetailLoading() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse px-6 py-12">
      <div className="h-10 max-w-[75%] rounded-lg bg-slate-200" />
      <div className="mt-4 h-4 max-w-[50%] rounded bg-slate-200" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="aspect-video rounded-xl bg-slate-200" />
        <div className="aspect-video rounded-xl bg-slate-200" />
        <div className="aspect-video rounded-xl bg-slate-200" />
      </div>
      <div className="mt-10 space-y-3">
        <div className="h-4 w-full rounded bg-slate-200" />
        <div className="h-4 w-full rounded bg-slate-200" />
        <div className="h-4 max-w-[66%] rounded bg-slate-200" />
      </div>
      <div className="mt-12">
        <div className="h-8 w-48 rounded bg-slate-200" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="h-32 rounded-xl bg-slate-200" />
          <div className="h-32 rounded-xl bg-slate-200" />
        </div>
      </div>
      <div className="mt-12">
        <div className="h-8 w-36 rounded bg-slate-200" />
        <div className="mt-6 h-24 rounded-xl bg-slate-200" />
        <div className="mt-4 space-y-3">
          <div className="h-16 rounded-lg bg-slate-200" />
          <div className="h-16 rounded-lg bg-slate-200" />
        </div>
      </div>
    </div>
  );
}
