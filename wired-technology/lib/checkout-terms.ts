export const OFFICE_DEPOSIT = 25000;
export const depositPaid = "IION_DEPOSIT_PAID";
export const depositOpen = "IION_DEPOSIT";
export const depositReview = "IION_DEPOSIT_REVIEW";
export function checkoutTerms(subtotal: number, office: boolean, cod: boolean, pickup = false, shipping = 0) {
  const fee = cod && !pickup ? Math.round(subtotal * 4 / 100) : 0;
  const deposit = office && cod && !pickup ? OFFICE_DEPOSIT : 0;
  return { fee, deposit, total: subtotal + fee + shipping, balance: subtotal + fee + shipping - deposit };
}
export function onlineAllowed(meta: { paymentChoice?: string; shippingQuoted?: boolean; stockValidated?: boolean; deposit?: number }) {
  return !!meta.stockValidated && (meta.deposit === OFFICE_DEPOSIT ||
    ((!meta.paymentChoice || meta.paymentChoice === "IION") && !!meta.shippingQuoted));
}
