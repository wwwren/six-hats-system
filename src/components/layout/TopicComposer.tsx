import { BriefComposer } from "../ui/BriefComposer";

interface TopicComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

export function TopicComposer(props: TopicComposerProps) {
  return (
    <div className="rounded-[28px] border border-slate-200 bg-white/90 p-4 shadow-sm">
      <BriefComposer {...props} />
    </div>
  );
}
