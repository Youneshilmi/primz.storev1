export function formatEuroAmount(amount: number): string {
  return new Intl.NumberFormat("fr-BE", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatActiveDuration(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes) || minutes <= 0) {
    return "À confirmer";
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours === 0) return `${minutes} min`;
  if (remainingMinutes === 0) return `${hours} h`;
  return `${hours} h ${remainingMinutes} min`;
}

export function formatPayoutDelay(minimumDays: number | null, maximumDays: number | null): string {
  if (minimumDays === null && maximumDays === null) return "À confirmer";
  if (minimumDays === 0 && maximumDays === 0) return "Immédiat";
  if (minimumDays === 0 && maximumDays === 2) return "Sous 48 h";
  if (minimumDays === null) return `Jusqu’à ${maximumDays} jours`;
  if (maximumDays === null) return `À partir de ${minimumDays} jours`;
  if (minimumDays === maximumDays) return `${minimumDays} ${minimumDays === 1 ? "jour" : "jours"}`;
  return `${minimumDays}–${maximumDays} jours`;
}
