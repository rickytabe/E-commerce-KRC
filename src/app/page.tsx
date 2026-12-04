import { BestSellers, CategoryTiles, ExploreAll, FlashDeals, HeroRow, TopBrands } from "@/components/store/home";

export default function HomePage() {
  return (
    <>
      <HeroRow />
      <FlashDeals />
      <CategoryTiles />
      <BestSellers />
      <ExploreAll />
      <TopBrands />
    </>
  );
}
