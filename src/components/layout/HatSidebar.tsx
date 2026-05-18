import { HAT_AGENTS } from "../../data/hats";

export function HatSidebar() {
  return (
    <aside className="rounded-[28px] border border-slate-200 bg-white/90 p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-800">六帽角色</h2>
      <div className="mt-4 space-y-3">
        {HAT_AGENTS.map((hat) => (
          <div
            className="rounded-2xl border border-slate-200 bg-white p-4"
            key={hat.id}
          >
            <div className="flex items-start gap-3">
              <span
                className="mt-1 inline-block h-4 w-4 rounded-full"
                style={{ backgroundColor: hat.color }}
              />
              <div>
                <p className="text-base font-semibold text-slate-900">
                  {hat.name}
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  {hat.description}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
