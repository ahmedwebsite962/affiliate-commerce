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
  shippingCost: number;
  items: {
    productExternalId: string;
    variantExternalId: string | null;
    quantity: number;
    unitPrice: number;
  }[];
  note: string | null;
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
    governorate: string;
    address: string;
  };
  items: { productExternalId: string; variantExternalId: string | null; quantity: number; unitPrice: number }[];
  referralCode: string | null;
  paymentMethod: string | null;
};

export interface CommercePlatform {
  readonly name: string;
  listCategories(): Promise<PlatformCategory[]>;
  listProducts(): Promise<PlatformProductSummary[]>;
  getProduct(externalId: string): Promise<PlatformProductDetail>;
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
