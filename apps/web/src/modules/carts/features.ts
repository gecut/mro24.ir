// The features of this module for other modules: no look, so a new design leaves them alone.
export type { CartOutcome } from "./_mutations.service";
export type { CartData } from "./_state.types";
export { useCartBar } from "./bar.feature.client";
export { type CardPurchase, type CardPurchaseProduct, useCardPurchase } from "./card-purchase.feature.client";
export { CartProvider, useCart, useCartOpener } from "./cart.provider.client";
export { type CartCheckoutLink, useCartCheckoutLink } from "./checkout-link.feature.client";
export { type DiscountAction, discountStep } from "./discount-step.util";
export { type CartSuggestions, type SuggestedProduct, useCartSuggestions } from "./suggestions.feature.client";
