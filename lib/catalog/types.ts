/** Store-facing catalog shapes (serializable, safe to pass to client components). Money in piasters. */

export type CategoryRef = { slug: string; name: string };

export type StoreCategory = CategoryRef & {
  thumb: string | null;
  /** Active products in this category or its children. */
  productCount: number;
};

export type StoreProductCard = {
  id: string;
  slug: string;
  name: string;
  /** Unit price the customer pays (sale price when discounted). */
  price: number;
  /** Original price when discounted, else null. */
  compareAtPrice: number | null;
  image: string | null;
  /** Most specific category, for the card label. */
  category: CategoryRef | null;
  /** Top-level store categories this product belongs to (for filtering). */
  topCategorySlugs: string[];
  inStock: boolean;
  /** Has variants → must be added to cart from the product page. */
  hasVariants: boolean;
  /** Plain-text summary (≤ 160 chars). */
  excerpt: string;
};

export type StoreVariant = {
  id: string;
  label: string;
  price: number;
  compareAtPrice: number | null;
  inStock: boolean;
};

export type StoreProductDetail = StoreProductCard & {
  images: string[];
  /** Sanitized HTML, safe to render. */
  descriptionHtml: string | null;
  metaDescription: string;
  sku: string | null;
  categories: CategoryRef[];
  variants: StoreVariant[];
  updatedAt: string;
};
