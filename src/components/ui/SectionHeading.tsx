import React from "react";

interface SectionHeadingProps {
  title: string;
  className?: string;
}

export function SectionHeading({ title, className = "" }: SectionHeadingProps) {
  return (
    <div className={`mb-7 sm:mb-9 ${className}`}>
      <div className="flex items-center justify-center gap-3 sm:gap-5">
        <span
          aria-hidden="true"
          className="flex-1 min-w-[20px] h-px bg-neutral-300/80"
        />
        <h2 className="font-serif text-lg sm:text-2xl md:text-3xl font-bold text-brand-black text-center tracking-tight whitespace-nowrap px-1">
          {title}
        </h2>
        <span
          aria-hidden="true"
          className="flex-1 min-w-[20px] h-px bg-neutral-300/80"
        />
      </div>
      <div aria-hidden="true" className="w-12 h-0.5 bg-brand-gold/85 mx-auto mt-2 rounded-full" />
    </div>
  );
}
