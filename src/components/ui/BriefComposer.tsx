interface BriefComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

export function BriefComposer({
  value,
  onChange,
  onSubmit
}: BriefComposerProps) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-lg text-indigo-500">
        ✦
      </div>
      <div className="flex-1">
        <label className="sr-only" htmlFor="design-brief">
          Design Brief
        </label>
        <input
          id="design-brief"
          className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-700 outline-none transition focus:border-indigo-300 focus:bg-white"
          placeholder="输入你的设计议题，例如：为求职类 AI 助手设计一套结果解释与推荐行动方案"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      <button
        className="h-11 rounded-xl bg-indigo-500 px-5 text-sm font-semibold text-white transition hover:bg-indigo-600"
        onClick={onSubmit}
        type="button"
      >
        Run Workflow
      </button>
    </div>
  );
}
