import type { StoreBenefit } from "@/data/home";

interface BenefitsSectionProps {
  benefits: StoreBenefit[];
}

export function BenefitsSection({ benefits }: BenefitsSectionProps) {
  return (
    <section
      aria-label="مزایای خرید از مستر اُ"
      className="section-animate mx-auto max-w-7xl px-4 sm:px-6"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {benefits.map((benefit) => (
          <div
            key={benefit.id}
            className="flex min-h-24 items-start gap-3.5 rounded-2xl bg-default/60 p-4 sm:min-h-0 sm:p-5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-[11px] font-black text-primary-foreground sm:text-xs">
              {benefit.badge}
            </span>
            <div className="space-y-1">
              <h2 className="text-xs font-extrabold text-foreground sm:text-sm">
                {benefit.title}
              </h2>
              <p className="text-[11px] leading-relaxed text-muted sm:text-xs">
                {benefit.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
