import { Award, Banknote, BookOpen, Cpu, HeartPulse, Leaf, Palette, Rocket, Sprout, type LucideIcon } from "lucide-react";

const symbols: { match: RegExp; icon: LucideIcon; tone: string }[] = [
  { match: /\b(agri\w*|food|farm\w*|seed systems)\b/i, icon: Sprout, tone: "bg-[#e4f2e3] text-[#306347]" },
  { match: /\b(climate|green|conservation|environment\w*|energy)\b/i, icon: Leaf, tone: "bg-[#dff1eb] text-[#266756]" },
  { match: /\b(health\w*|medical|care)\b/i, icon: HeartPulse, tone: "bg-[#fbe7e5] text-[#94423d]" },
  { match: /\b(art|arts|creative|culture|media|film)\b/i, icon: Palette, tone: "bg-[#f1e8f6] text-[#734786]" },
  { match: /\b(tech\w*|digital|software|innovation|ai)\b/i, icon: Cpu, tone: "bg-[#e1ebfa] text-[#395987]" },
  { match: /\b(fellowship|scholarship|education|research|training)\b/i, icon: BookOpen, tone: "bg-[#e4ecf6] text-[#405f86]" },
  { match: /\b(accelerator|incubator|startup)\b/i, icon: Rocket, tone: "bg-[#fff0d5] text-[#815518]" },
  { match: /\b(award|prize|competition)\b/i, icon: Award, tone: "bg-[#ffeadc] text-[#944820]" },
];

export function OpportunityIcon({ title, type, tags }: { title: string; type?: string | null; tags?: string[] | null }) {
  const symbol = symbols.find(({ match }) => match.test(title))
    ?? symbols.find(({ match }) => match.test([type, ...(tags ?? [])].join(" ")));
  const Icon = symbol?.icon ?? Banknote;
  return (
    <span aria-hidden="true" className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${symbol?.tone ?? "bg-[#ffeadc] text-[#944820]"}`}>
      <Icon className="h-5 w-5" strokeWidth={1.8} />
    </span>
  );
}
