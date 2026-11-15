import { ResponsiveContainer, PieChart, Pie, Legend, Tooltip } from "recharts";

export function ChartCard({
  data,
}: {
  data: Array<{ name: string; value: number }>;
}) {
  return (
    // minWidth/minHeight on the wrapper is what silences the Recharts "width(0) height(0)" warning
    // seen in Finding D6: ResponsiveContainer needs a non-zero-size parent on first paint.
    <div
      className="min-w-0 w-full"
      style={{ width: "100%", height: 280, minWidth: 0 }}
    >
      <ResponsiveContainer
        width="100%"
        height={280}
        minWidth={1}
        minHeight={1}
        initialDimension={{ width: 320, height: 280 }}
      >
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" outerRadius={80} />
          <Tooltip />
          <Legend
            wrapperStyle={{
              fontSize: 12,
              whiteSpace: "normal",
              overflowWrap: "break-word",
            }}
            layout="horizontal"
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
