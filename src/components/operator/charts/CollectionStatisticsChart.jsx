"use client";

export default function CollectionStatisticsChart({ data }) {
  const maxValue = Math.max(
    1,
    ...data.flatMap((item) => [item.collected, item.completed])
  );
  const chartHeight = 220;
  const chartTop = 12;
  const chartLeft = 42;
  const chartWidth = 540;
  const slotWidth = chartWidth / data.length;
  const barWidth = Math.min(18, slotWidth * 0.22);

  return (
    <div
      className="h-72 min-w-0"
      role="img"
      aria-label="Monthly collection statistics bar chart"
    >
      <svg
        viewBox="0 0 600 288"
        className="h-full w-full"
        role="img"
        aria-label="Collected and completed requests by month"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = chartTop + chartHeight - ratio * chartHeight;
          const value = Math.round(maxValue * ratio);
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
                {value}
              </text>
            </g>
          );
        })}
        {data.map((item, index) => {
          const centerX = chartLeft + slotWidth * index + slotWidth / 2;
          const collectedHeight = (item.collected / maxValue) * chartHeight;
          const completedHeight = (item.completed / maxValue) * chartHeight;
          return (
            <g key={item.month}>
              <rect
                x={centerX - barWidth - 2}
                y={chartTop + chartHeight - collectedHeight}
                width={barWidth}
                height={collectedHeight}
                rx="3"
                fill="#003629"
              >
                <title>{`${item.month}: ${item.collected} collected`}</title>
              </rect>
              <rect
                x={centerX + 2}
                y={chartTop + chartHeight - completedHeight}
                width={barWidth}
                height={completedHeight}
                rx="3"
                fill="#D97736"
              >
                <title>{`${item.month}: ${item.completed} completed`}</title>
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
        <g transform="translate(220 270)">
          <rect width="10" height="10" rx="2" fill="#003629" />
          <text x="16" y="9" fontSize="11" fill="currentColor">Collected</text>
          <rect x="95" width="10" height="10" rx="2" fill="#D97736" />
          <text x="111" y="9" fontSize="11" fill="currentColor">Completed</text>
        </g>
      </svg>
    </div>
  );
}
