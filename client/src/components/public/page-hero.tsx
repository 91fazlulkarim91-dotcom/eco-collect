import type { CSSProperties, ReactNode } from "react";

type PageHeroProps = {
  eyebrow: string;
  title: ReactNode;
  description: string;
  imageUrl: string;
  children?: ReactNode;
  compact?: boolean;
};

function PageHero({
  eyebrow,
  title,
  description,
  imageUrl,
  children,
  compact = false,
}: PageHeroProps) {
  const backgroundStyle: CSSProperties = {
    backgroundImage: `linear-gradient(90deg, rgb(9 35 23 / 88%) 0%, rgb(9 35 23 / 70%) 48%, rgb(9 35 23 / 32%) 100%), url("${imageUrl}")`,
  };

  return (
    <section
      className={`relative isolate flex items-center overflow-hidden bg-[#102d1e] bg-cover bg-center text-white ${
        compact ? "min-h-[320px] py-16 sm:min-h-[360px]" : "min-h-[540px] py-20 sm:min-h-[620px]"
      }`}
      style={backgroundStyle}
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className={`max-w-3xl ${compact ? "max-w-2xl" : ""}`}>
          <p className="mb-4 inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-emerald-100 backdrop-blur">
            {eyebrow}
          </p>
          <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-[-0.04em] sm:text-5xl lg:text-6xl">
            {title}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
            {description}
          </p>
          {children ? (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">{children}</div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export { PageHero };
