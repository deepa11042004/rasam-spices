import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PackagingGallery from "@/components/PackagingGallery";
import ProductPrevNextNav from "@/components/ProductPrevNextNav";
import RelatedProducts from "@/components/RelatedProducts";
import { getCategory } from "@/data/products";
import {
  getPublicProductBySlug,
  getPublicProductById,
  getProductSlugById,
  getPublicProducts,
} from "@/lib/public-products";

export const dynamic = "force-dynamic";

/**
 * Resolve a product from the [id] route parameter.
 * 1. Try slug lookup first (the new canonical URL form).
 * 2. If not found by slug, check if it's an internal ID and redirect to the slug URL.
 * 3. If the ID exists but has no slug yet, show the product (graceful fallback).
 */
async function resolveProduct(param: string) {

  // 1. Try slug first
  const bySlug = await getPublicProductBySlug(param);
  if (bySlug) return { product: bySlug, shouldRedirect: false };

  // 2. Try ID — if found and has a slug, redirect
  const slug = await getProductSlugById(param);
  if (slug) {
    // The param was an ID, and the product has a slug → permanent redirect
    return { product: null, shouldRedirect: true, redirectSlug: slug };
  }

  // 3. Try ID without slug (legacy/backfill-pending product)
  const byId = await getPublicProductById(param);
  if (byId) return { product: byId, shouldRedirect: false };

  return { product: null, shouldRedirect: false };
}

export async function generateMetadata(props: PageProps<"/products/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const { product } = await resolveProduct(id);
  if (!product) return {};
  return {
    title: product.name,
    description: product.tagline ?? `${product.name} from RASAM Spices.`,
  };
}

export default async function ProductPage(props: PageProps<"/products/[id]">) {
  const { id } = await props.params;
  // Both requests start together; the full list is needed for related products.
  const [result, allVisible] = await Promise.all([resolveProduct(id), getPublicProducts()]);

  if (result.shouldRedirect && result.redirectSlug) {
    redirect(`/products/${result.redirectSlug}`);
  }

  const product = result.product;
  if (!product) notFound();

  const categoryProducts = allVisible.filter((p) => p.category === product.category);

  const category = getCategory(product.category);
  const sizes = product.packSizes?.join(", ");

  // Deep-link straight into the matching Contact page form, with this product
  // already selected there (see ContactFormTabs.tsx's readInitialTab/readInitialSelection).
  // Enquiry links always use the internal ID, not the slug.
  const businessEnquiryHref = `/contact?form=business&product=${product.id}`;
  const sampleRequestHref = `/contact?form=sample&product=${product.id}`;

  return (
    <section className="bg-parchment">
      <div className="mx-auto max-w-7xl px-6 pb-16 pt-8 lg:px-10 lg:pb-24">
        {/* A. Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-sm text-earth-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li className="flex items-center gap-2">
              <Link href="/" className="underline-offset-4 hover:text-spice hover:underline">
                Home
              </Link>
              <span aria-hidden="true">/</span>
            </li>
            <li className="flex items-center gap-2">
              <Link href="/products" className="underline-offset-4 hover:text-spice hover:underline">
                Products
              </Link>
              <span aria-hidden="true">/</span>
            </li>
            <li className="flex items-center gap-2">
              <Link
                href={`/products#${category.id}`}
                className="underline-offset-4 hover:text-spice hover:underline"
              >
                {category.name}
              </Link>
              <span aria-hidden="true">/</span>
            </li>
            <li aria-current="page" className="text-earth">
              {product.name}
            </li>
          </ol>
        </nav>

        {/* Prev/next (mobile): under the breadcrumb, out of the way of the gallery and details. */}
        <ProductPrevNextNav product={product} categoryProducts={categoryProducts} variant="mobile" />

        {/* B. Main product presentation */}
        <div className="relative mt-8 grid gap-8 md:grid-cols-[minmax(0,300px)_1fr] md:gap-10 lg:grid-cols-[minmax(0,480px)_1fr] lg:gap-16 xl:grid-cols-[minmax(0,560px)_1fr]">
          {/* Prev/next (desktop/tablet): outside both columns, vertically centred on this section. */}
          <ProductPrevNextNav product={product} categoryProducts={categoryProducts} variant="desktop" />

          <PackagingGallery product={product} />

          <div className="md:sticky md:top-28 md:self-start">
            <p className="eyebrow">{category.name}</p>
            <h1 className="display-heading mt-4 text-4xl text-earth sm:text-5xl lg:text-6xl">
              {product.name}
            </h1>
            {product.tagline && (
              <p className="mt-3 text-lg font-medium text-spice">{product.tagline}</p>
            )}
            {product.description && (
              <p className="mt-6 max-w-xl text-lg leading-8 text-earth-muted">
                {product.description}
              </p>
            )}

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={businessEnquiryHref} className="btn btn-primary">
                Business Enquiry
              </Link>
              <Link href={sampleRequestHref} className="btn btn-indigo">
                Sample Request
              </Link>
            </div>
          </div>
        </div>

        {/* C. Product information */}
        <section aria-labelledby="product-info-heading" className="mt-16 lg:mt-24">
          <div className="max-w-3xl border-t border-turmeric/30 pt-10">
            <h2 id="product-info-heading" className="display-heading text-3xl text-earth sm:text-4xl">
              Product information
            </h2>

            <dl className="mt-8 divide-y divide-turmeric/30 border-y border-turmeric/30">
              <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:gap-4">
                <dt className="w-40 shrink-0 text-sm font-semibold text-earth">Category</dt>
                <dd className="text-sm leading-6 text-earth-muted">{category.name}</dd>
              </div>
              {product.packFormat && (
                <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:gap-4">
                  <dt className="w-40 shrink-0 text-sm font-semibold text-earth">Packaging type</dt>
                  <dd className="text-sm leading-6 text-earth-muted">{product.packFormat}</dd>
                </div>
              )}
              {sizes && (
                <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:gap-4">
                  <dt className="w-40 shrink-0 text-sm font-semibold text-earth">Pack sizes</dt>
                  <dd className="text-sm leading-6 text-earth-muted">{sizes}</dd>
                </div>
              )}
            </dl>
          </div>
        </section>

        {/* D. Related products */}
        <RelatedProducts product={product} categoryProducts={categoryProducts} />

        {/* E. Product enquiry section */}
        <section aria-labelledby="enquiry-heading" className="mt-20 lg:mt-28">
          <div className="rounded-card border border-turmeric/35 bg-forest-deep px-6 py-10 text-center shadow-card sm:px-10 sm:py-14">
            <p className="eyebrow eyebrow-light justify-center">Trade enquiries</p>
            <h2 id="enquiry-heading" className="display-heading mt-4 text-3xl text-parchment sm:text-4xl">
              Stock {product.name} at your business
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-parchment/80">
              We welcome enquiries from retailers, wholesalers and distributors interested in
              RASAM {product.name}. Reach out and our team will get back to you with pricing and
              availability.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href={businessEnquiryHref} className="btn btn-primary">
                Business Enquiry
              </Link>
              <Link href={sampleRequestHref} className="btn btn-indigo">
                Sample Request
              </Link>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
