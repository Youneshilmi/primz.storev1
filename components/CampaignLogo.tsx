import Image from "next/image";

interface CampaignLogoProps {
  company: string;
  logoUrl: string | null | undefined;
  size?: number;
}

export function CampaignLogo({ company, logoUrl, size = 48 }: CampaignLogoProps) {
  const initials = company.replace(/[^A-Z0-9]/gi, "").slice(0, 2).toUpperCase();
  const localLogoUrl = logoUrl?.startsWith("/logos/") ? logoUrl : null;

  return (
    <span
      role="img"
      aria-label={`${company} logo`}
      className="grid shrink-0 place-items-center overflow-hidden rounded-xl border border-[var(--color-border)] bg-white p-1.5"
      style={{ width: size, height: size }}
    >
      {localLogoUrl ? (
        <Image src={localLogoUrl} alt="" width={size - 12} height={size - 12} className="h-full w-full object-contain" />
      ) : (
        <span aria-hidden="true" className="text-sm font-bold tracking-tight text-voltage-violet">{initials}</span>
      )}
    </span>
  );
}
