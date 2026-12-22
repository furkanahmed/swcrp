"use client";

const CHART_COLORS = ["#003629", "#50625B", "#D97736", "#8ABDA9", "#753400"];

function polarPoint(cx, cy, radius, angle) {
  const radians = (angle * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(radians),
    y: cy + radius * Math.sin(radians),
  };
}

function pieSlice(cx, cy, radius, startAngle, endAngle) {
  const start = polarPoint(cx, cy, radius, endAngle);
  const end = polarPoint(cx, cy, radius, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export default function WasteCategoryDistributionChart({
  data,
  formatWeight,
}) {
  const total = data.reduce((sum, item) => sum + item.totalWeight, 0);
  const slices = data.reduce(
    (result, item, index) => {
      const sliceAngle = total > 0 ? (item.totalWeight / total) * 360 : 0;
      const startAngle = result.angle;
      result.items.push({
        item,
        index,
        startAngle,
        endAngle: startAngle + sliceAngle,
      });
      result.angle += sliceAngle;
      return result;
    },
    { angle: -90, items: [] }
  ).items;

  return (
    <div
      className="h-72 min-w-0"
      role="img"
      aria-label="Collected waste weight by category pie chart"
    >
      <svg
        viewBox="0 0 600 288"
        className="h-full w-full"
        role="img"
        aria-label="Collected waste weight by category"
      >
        <g>
          {slices.map(({ item, index, startAngle, endAngle }) => {
            return (
              <path
                key={item.category}
                d={pieSlice(180, 135, 105, startAngle, endAngle)}
                fill={CHART_COLORS[index % CHART_COLORS.length]}
                stroke="#FFFFFF"
                strokeWidth="2"
              >
                <title>{`${item.category}: ${formatWeight(item.totalWeight)}`}</title>
              </path>
            );
          })}
        </g>
        <g transform="translate(330 35)">
          {data.map((item, index) => (
            <g key={item.category} transform={`translate(0 ${index * 38})`}>
              <rect
                width="12"
                height="12"
                rx="2"
                y="2"
                fill={CHART_COLORS[index % CHART_COLORS.length]}
              />
              <text x="20" y="12" fontSize="12" fill="currentColor">
                {item.category}
              </text>
              <text x="20" y="28" fontSize="11" fill="currentColor" opacity="0.75">
                {formatWeight(item.totalWeight)}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
