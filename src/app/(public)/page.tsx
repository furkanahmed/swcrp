import type { Metadata } from "next";
import HeroSection from "@/components/home/HeroSection";
import HomeCategories from "@/components/home/HomeCategories";
import WhyChooseUs from "@/components/home/WhyChooseUs";
import HowItWorks from "@/components/home/HowItWorks";
import RecyclingAwareness from "@/components/home/RecyclingAwareness";
import HomeFaq from "@/components/home/HomeFaq";
import HomeCta from "@/components/home/HomeCta";

export const metadata: Metadata = {
  title: { absolute: "EcoCollect — Smart Waste Collection & Recycling" },
  description:
    "Schedule doorstep waste collection, follow every pickup, pay securely, and see how your recyclable and non-recyclable waste is processed with EcoCollect.",
};

export default function HomePage() {
  return (
    <div className="flex flex-col">
      <HeroSection />
      <HomeCategories />
      <WhyChooseUs />
      <HowItWorks />
      <RecyclingAwareness />
      <HomeFaq />
      <HomeCta />
    </div>
  );
}
