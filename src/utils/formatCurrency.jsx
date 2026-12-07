// Amounts are stored in kobo (smallest unit) to avoid floating-point issues
export const formatCurrency = (amountInKobo) => {
  if (amountInKobo === null || amountInKobo === undefined) return "₦0.00";
  const amount = Number(amountInKobo) / 100;
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
};

export const parseKobo = (nairaAmount) => {
  return Math.round(Number(nairaAmount) * 100);
};
