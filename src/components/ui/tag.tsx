// Small rectangular status label. Used only where the label is real state
// (payment, task, vendor, note status), never as decoration.
type Tone = "neutral" | "accent" | "ok" | "warn" | "danger";

const tones: Record<Tone, string> = {
  neutral: "bg-sunken text-muted border-line",
  accent: "bg-accent-soft text-accent border-accent/25",
  ok: "bg-ok-soft text-ok border-ok/25",
  warn: "bg-warn-soft text-warn border-warn/25",
  danger: "bg-danger-soft text-danger border-danger/25",
};

export function Tag({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-[3px] border px-1.5 py-0.5 text-[12px] font-medium leading-none whitespace-nowrap ${tones[tone]}`}>
      {children}
    </span>
  );
}
