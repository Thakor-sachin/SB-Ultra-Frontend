interface HomeHeroProps {
  deviceCount: number;
}

export function HomeHero({ deviceCount }: HomeHeroProps) {
  return (
    <section
      aria-labelledby="home-hero-heading"
      className="rounded-2xl border border-[#e2e8f0] bg-white px-5 py-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:px-7 sm:py-7 lg:px-8"
    >
      <div className="max-w-2xl space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2563eb]">
          SB Ultra Hardware Database
        </p>
        <h1
          id="home-hero-heading"
          className="font-display text-2xl font-extrabold tracking-tight text-[#0f172a] sm:text-3xl lg:text-4xl"
        >
          Verified Smartphone &amp; Laptop Specs
        </h1>
        <p className="text-sm leading-relaxed text-[#475569] sm:text-[15px]">
          No-fluff, structured spec sheets in global metric units with INR &amp;
          USD pricing across {deviceCount}{" "}
          {deviceCount === 1 ? "device" : "devices"}.
        </p>
      </div>
    </section>
  );
}
