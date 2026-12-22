import { getFeaturedProducts, getNewArrivals, listCategories } from "@/features/catalog/queries";
import { BrandStory } from "@/features/home/components/brand-story";
import { CategorySection } from "@/features/home/components/category-section";
import { FeaturedProducts } from "@/features/home/components/featured-products";
import { Hero } from "@/features/home/components/hero";
import { NewArrivals } from "@/features/home/components/new-arrivals";
import { Newsletter } from "@/features/home/components/newsletter";

/** Home — prerendered; catalog queries are cached (`use cache`, tag `catalog`). */
export default async function HomePage() {
  const [categories, featured, newArrivals] = await Promise.all([
    listCategories(),
    getFeaturedProducts(),
    getNewArrivals(),
  ]);

  return (
    <>
      <Hero />
      <CategorySection categories={categories} />
      {featured.spotlight && <FeaturedProducts spotlight={featured.spotlight} picks={featured.picks} />}
      {newArrivals.length > 0 && <NewArrivals products={newArrivals} />}
      <BrandStory />
      <Newsletter />
    </>
  );
}
