/**
 * Platform-neutral commerce interface. The rest of the app depends on THIS, never on
 * EasyOrders types, so the backend platform can be replaced by another implementation.
 * All money is integer piasters.
 */

export type PlatformCategory = {
  externalId: string;
  name: string;
  slug: string;
  thumb: string | null;
  parentExternalId: string | null;
  position: number;
};

export type PlatformProductSummary = {
  externalId: string;
  updatedAt: Date | null;
  name: string;
  slug: string;
  price: number;
  salePrice: number | null;
  descriptionHtml: string | null;
  thumb: string | null;
  images: string[];
  position: number;
  hidden: boolean;
  quantity: number;
  trackStock: boolean;
};

export type PlatformVariant = {
  externalId: string;
  /** Human label, e.g. "أحمر / XL". */
  label: string;
  props: { name: string; value: string }[];
  price: number;
  salePrice: number | null;
  quantity: number;
};

export type PlatformProductDetail = PlatformProductSummary & {
  sku: string | null;
  metaDescription: string | null;
  categoryExternalIds: string[];
  variants: PlatformVariant[];
  /** Sanitized raw payload for debugging (no cost price). */
  raw: Record<string, unknown>;
};

export type PlatformOrderInput = {
  customer: {
    fullName: string;
    phone: string;
    phoneAlt: string | null;
    governorate: string;
    address: string;
  };
  paymentMethod: "cod";
  /** Piasters, charged to the customer. */
  shippingCost: number;
  items: {
    productExternalId: string;
    variantExternalId: string | null;
    quantity: number;
    /** Unit price in piasters the customer pays (store price, or affiliate price for WhatsApp orders). */
    unitPrice: number;
  }[];
  note: string | null;
  /** Our own reference (checkout intent id) stored on the platform order. */
  reference: string;
};

export type PlatformOrderCreated = {
  externalId: string;
  number: string | null;
  status: string;
  productsTotal: number;
  shippingCost: number;
  total: number;
};

export type PlatformOrder = {
  externalId: string;
  /** Short number shown in the platform dashboard. */
  number: string | null;
  status: string;
  createdAt: Date | null;
  updatedAt: Date | null;
  productsTotal: number;
  shippingCost: number;
  total: number;
  customer: {
    fullName: string;
    phone: string;
    phoneAlt: string | null;
    /** As spelled by the platform (may differ from our governorate list). */
    governorate: string;
    address: string;
  };
  items: { productExternalId: string; variantExternalId: string | null; quantity: number; unitPrice: number }[];
  /** Referral code captured by the platform storefront (?ref=CODE), if any. */
  referralCode: string | null;
  paymentMethod: string | null;
};

export interface CommercePlatform {
  readonly name: string;
  listCategories(): Promise<PlatformCategory[]>;
  listProducts(): Promise<PlatformProductSummary[]>;
  getProduct(externalId: string): Promise<PlatformProductDetail>;
  /** NOT retried on timeouts/5xx: a retry could create a duplicate order. */
  createOrder(input: PlatformOrderInput): Promise<PlatformOrderCreated>;
  getOrder(externalId: string): Promise<PlatformOrder>;
}

export class PlatformError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
    readonly retryable: boolean,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "PlatformError";
  }
}
