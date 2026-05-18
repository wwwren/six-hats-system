export function EmptyState() {
  return (
    <div className="flex h-full min-h-[360px] items-center justify-center rounded-[28px] border border-dashed border-slate-300 bg-white/80">
      <div className="max-w-md text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
          Brainstorm Canvas
        </p>
        <h2 className="mt-3 text-2xl font-semibold text-slate-900">
          等待一个设计议题
        </h2>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          在下方输入问题后，系统会自动模拟六顶思考帽协作，并在画布中生成结构化节点和逻辑连线。
        </p>
      </div>
    </div>
  );
}
