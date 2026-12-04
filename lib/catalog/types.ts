export type CategoryRef = { slug: string; name: string };

export type StoreCategory = CategoryRef & {
  thumb: string | null;
  productCount: number;
};

export type StoreProductCard = {
  id: string;
  slug: string;
  name: string;
  price: number;
  compareAtPrice: number | null;
  image: string | null;
  category: CategoryRef | null;
  topCategorySlugs: string[];
  inStock: boolean;
  hasVariants: boolean;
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
  descriptionHtml: string | null;
  metaDescription: string;
  sku: string | null;
  categories: CategoryRef[];
  variants: StoreVariant[];
  updatedAt: string;
};
