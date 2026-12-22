"use client";

import { useEffect, useRef, useState } from "react";
import CollectionStatisticsChart from "./charts/CollectionStatisticsChart";
import WasteCategoryDistributionChart from "./charts/WasteCategoryDistributionChart";
import CollectedWasteWeightChart from "./charts/CollectedWasteWeightChart";

function ChartCard({ title, description, empty, children }) {
  const cardRef = useRef(null);
  const [chartReady, setChartReady] = useState(false);

  useEffect(() => {
    if (empty) return;

    const card = cardRef.current;
    if (!card) return;

    if (typeof IntersectionObserver === "undefined") {
      const timeoutId = window.setTimeout(() => setChartReady(true), 0);
      return () => window.clearTimeout(timeoutId);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setChartReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: "100px" }
    );

    observer.observe(card);
    return () => observer.disconnect();
  }, [empty]);

  return (
    <section
      ref={cardRef}
      className="card border border-base-300 bg-base-100 shadow-sm"
      aria-busy={!empty && !chartReady}
    >
      <div className="card-body">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-sm text-base-content/70">{description}</p>
        </div>
        {empty ? (
          <div className="flex min-h-64 items-center justify-center text-center text-sm text-base-content/70">
            Not enough collection data to display this chart yet.
          </div>
        ) : chartReady ? (
          children
        ) : (
          <div className="skeleton h-72 w-full" aria-hidden="true" />
        )}
      </div>
    </section>
  );
}

export default function OperatorDashboardCharts({
  overview,
  months,
  formatWeight,
}) {
  const collectionStatsByMonth = new Map(
    overview.monthlyCollectionStats.map((item) => [item.month, item])
  );
  const collectionChartData = months.map(({ month, label }) => {
    const stats = collectionStatsByMonth.get(month);
    return {
      month: label,
      collected: stats?.collectedRequests ?? 0,
      completed: stats?.completedRequests ?? 0,
    };
  });
  const weightByMonth = new Map(
    overview.monthlyWasteWeight.map((item) => [item.month, item.totalWeight])
  );
  const wasteChartData = months.map(({ month, label }) => ({
    month: label,
    totalWeight: weightByMonth.get(month) ?? 0,
  }));
  const hasCollectionStats = collectionChartData.some(
    (item) => item.collected > 0 || item.completed > 0
  );
  const hasWasteStats = wasteChartData.some((item) => item.totalWeight > 0);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ChartCard
        title="Collection Statistics"
        description="Collected and completed assigned requests by collection month"
        empty={!hasCollectionStats}
      >
        <CollectionStatisticsChart data={collectionChartData} />
      </ChartCard>

      <ChartCard
        title="Waste Category Distribution"
        description="Actual collected weight by waste category"
        empty={overview.categoryDistribution.length === 0}
      >
        <WasteCategoryDistributionChart
          data={overview.categoryDistribution}
          formatWeight={formatWeight}
        />
      </ChartCard>

      <div className="lg:col-span-2">
        <ChartCard
          title="Collected Waste Weight"
          description="Actual waste collected each month over the last six months"
          empty={!hasWasteStats}
        >
          <CollectedWasteWeightChart
            data={wasteChartData}
            formatWeight={formatWeight}
          />
        </ChartCard>
      </div>
    </div>
  );
}
