"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const tooltipStyle = {
  background: "#0e1218",
  border: "1px solid #1c2430",
  fontSize: 12,
  color: "#e8edf4",
};

function ChartFrame({ children }: { children: React.ReactNode }): React.ReactElement {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  return (
    <div className="h-48 w-full">
      {mounted ? children : <div className="h-full w-full bg-raised/40" />}
    </div>
  );
}

export function AlertAreaChart({
  data,
}: {
  data: { hour: string; count: number }[];
}): React.ReactElement {
  const rows = data.map((d) => ({
    ...d,
    label: new Date(d.hour).toISOString().slice(11, 16),
  }));
  return (
    <ChartFrame>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows}>
          <CartesianGrid stroke="#1c2430" strokeDasharray="3 3" />
          <XAxis dataKey="label" stroke="#7a8799" fontSize={11} />
          <YAxis stroke="#7a8799" fontSize={11} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Area type="monotone" dataKey="count" stroke="#6ee7f5" fill="rgba(110,231,245,0.15)" />
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function SeverityBars({
  data,
}: {
  data: { name: string; count: number }[];
}): React.ReactElement {
  return (
    <ChartFrame>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid stroke="#1c2430" strokeDasharray="3 3" />
          <XAxis dataKey="name" stroke="#7a8799" fontSize={11} />
          <YAxis stroke="#7a8799" fontSize={11} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="count" fill="#5b9fd4" />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
