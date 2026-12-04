import Image from "next/image";

interface BrandLogoProps {
  size?: number;
  tagline?: boolean;
}

export function BrandLogo({ size = 44, tagline = false }: BrandLogoProps) {
  return (
    <span className="flex items-center gap-3">
      <Image src="/primz-mark.svg" alt="" width={size} height={size} />
      <span className="flex flex-col leading-none">
        <span className="text-lg font-extrabold tracking-[-0.06em] text-carbon">
          primz<span className="text-voltage-violet">.store</span>
        </span>
        {tagline && (
          <span className="mt-1.5 hidden text-[9px] font-bold tracking-[0.12em] text-[var(--color-muted)] sm:block">
            LES PRIMES QUI COMPTENT
          </span>
        )}
      </span>
    </span>
  );
}
