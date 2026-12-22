"use client";

export default function CollectedWasteWeightChart({ data, formatWeight }) {
  const maxValue = Math.max(1, ...data.map((item) => item.totalWeight));
  const chartHeight = 220;
  const chartTop = 12;
  const chartLeft = 58;
  const chartWidth = 524;
  const slotWidth = chartWidth / data.length;
  const barWidth = Math.min(42, slotWidth * 0.5);

  return (
    <div
      className="h-72 min-w-0"
      role="img"
      aria-label="Monthly collected waste weight bar chart"
    >
      <svg
        viewBox="0 0 600 288"
        className="h-full w-full"
        role="img"
        aria-label="Collected waste weight by month"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = chartTop + chartHeight - ratio * chartHeight;
          const value = maxValue * ratio;
          return (
            <g key={ratio}>
              <line
                x1={chartLeft}
                x2={chartLeft + chartWidth}
                y1={y}
                y2={y}
                stroke="#C0C9C3"
                strokeDasharray={ratio === 0 ? undefined : "3 3"}
              />
              <text x={chartLeft - 8} y={y + 4} textAnchor="end" fontSize="11" fill="currentColor">
                {Number(value.toFixed(1))}
              </text>
            </g>
          );
        })}
        {data.map((item, index) => {
          const centerX = chartLeft + slotWidth * index + slotWidth / 2;
          const height = (item.totalWeight / maxValue) * chartHeight;
          return (
            <g key={item.month}>
              <rect
                x={centerX - barWidth / 2}
                y={chartTop + chartHeight - height}
                width={barWidth}
                height={height}
                rx="4"
                fill="#50625B"
              >
                <title>{`${item.month}: ${formatWeight(item.totalWeight)}`}</title>
              </rect>
              <text
                x={centerX}
                y={chartTop + chartHeight + 18}
                textAnchor="middle"
                fontSize="11"
                fill="currentColor"
              >
                {item.month}
              </text>
            </g>
          );
        })}
        <g transform="translate(245 270)">
          <rect width="10" height="10" rx="2" fill="#50625B" />
          <text x="16" y="9" fontSize="11" fill="currentColor">Collected weight</text>
        </g>
      </svg>
    </div>
  );
}
