"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney } from "@/lib/requestValidation";

const CHART_COLORS = ["#003629", "#50625B", "#D97736", "#8ABDA9", "#753400"];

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
      className="card min-w-0 border border-base-300 bg-base-100 shadow-sm"
    >
      <div className="card-body">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-sm text-base-content/70">{description}</p>
        </div>
        {empty ? (
          <div className="flex min-h-64 items-center justify-center text-center text-sm text-base-content/70">
            Not enough data to display this chart yet.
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

export default function AdminDashboardCharts({ overview, months }) {
  const requestMap = new Map(
    overview.monthlyCollectionRequests.map((item) => [item.month, item.value])
  );
  const revenueMap = new Map(
    overview.monthlyRevenue.map((item) => [item.month, item.value])
  );
  const monthlyRequestData = months.map(({ month, label }) => ({
    month: label,
    requests: requestMap.get(month) ?? 0,
  }));
  const monthlyRevenueData = months.map(({ month, label }) => ({
    month: label,
    revenue: revenueMap.get(month) ?? 0,
  }));
  const recycledData = [
    { name: "Recyclable", value: overview.recycledVsNonRecycled.recyclableWeight },
    { name: "Non-Recyclable", value: overview.recycledVsNonRecycled.nonRecyclableWeight },
  ];
  const hasMonthlyRequests = monthlyRequestData.some((item) => item.requests > 0);
  const hasMonthlyRevenue = monthlyRevenueData.some((item) => item.revenue > 0);
  const hasRecycledData = recycledData.some((item) => item.value > 0);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ChartCard
        title="Monthly Collection Requests"
        description="New requests submitted over the last six months"
        empty={!hasMonthlyRequests}
      >
        <div className="h-72 min-w-0" role="img" aria-label="Monthly collection requests bar chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyRequestData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#C0C9C3" />
              <XAxis dataKey="month" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="requests" name="Requests" fill="#003629" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard
        title="Monthly Revenue"
        description="Paid Stripe revenue over the last six months"
        empty={!hasMonthlyRevenue}
      >
        <div className="h-72 min-w-0" role="img" aria-label="Monthly revenue bar chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyRevenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#C0C9C3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => formatMoney(Number(value))} />
              <Bar dataKey="revenue" name="Revenue" fill="#50625B" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard
        title="Waste Category Distribution"
        description="Collected weight by saved category name"
        empty={overview.categoryDistribution.length === 0}
      >
        <div className="h-72 min-w-0" role="img" aria-label="Waste category distribution pie chart">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={overview.categoryDistribution}
                dataKey="totalWeight"
                nameKey="category"
                cx="50%"
                cy="50%"
                outerRadius="72%"
                isAnimationActive={false}
              >
                {overview.categoryDistribution.map((item, index) => (
                  <Cell key={item.category} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => `${Number(value).toFixed(3)} kg`} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard
        title="Recycled vs Non-Recycled Waste"
        description="Recycling record weight totals"
        empty={!hasRecycledData}
      >
        <div className="h-72 min-w-0" role="img" aria-label="Recycled and non-recycled waste pie chart">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={recycledData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius="72%"
                isAnimationActive={false}
              >
                <Cell fill="#1B4D3E" />
                <Cell fill="#D97736" />
              </Pie>
              <Tooltip formatter={(value) => `${Number(value).toFixed(3)} kg`} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard
        title="Collection Request Status Distribution"
        description="All requests grouped by current workflow status"
        empty={overview.statusDistribution.length === 0}
      >
        <div className="h-72 min-w-0" role="img" aria-label="Collection request status distribution bar chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={overview.statusDistribution} layout="vertical" margin={{ left: 18 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#C0C9C3" />
              <XAxis type="number" allowDecimals={false} />
              <YAxis type="category" dataKey="status" width={130} />
              <Tooltip />
              <Bar dataKey="value" name="Requests" fill="#003629" radius={[0, 4, 4, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard
        title="Area-wise Collection Statistics"
        description="Actual collected weight and request count by pickup area"
        empty={overview.areaStats.length === 0}
      >
        <div className="h-72 min-w-0" role="img" aria-label="Area-wise collection statistics bar chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={overview.areaStats}>
              <CartesianGrid strokeDasharray="3 3" stroke="#C0C9C3" />
              <XAxis dataKey="area" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="totalWeight" name="Collected kg" fill="#50625B" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </div>
  );
}
