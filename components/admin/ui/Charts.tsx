'use client';

import React from 'react';

interface ChartData {
  label: string;
  amount: number;
  color: string;
}

interface LineData {
  date: string;
  amount: number;
}

export function DonutChart({ data, size = 200, thickness = 20 }: { data: ChartData[], size?: number, thickness?: number }) {
  const total = data.reduce((acc, curr) => acc + curr.amount, 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  
  let currentOffset = 0;

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {data.map((item, i) => {
          if (total === 0) return null;
          const percentage = item.amount / total;
          const strokeDasharray = `${percentage * circumference} ${circumference}`;
          const strokeDashoffset = -currentOffset;
          currentOffset += percentage * circumference;

          return (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke={item.color}
              strokeWidth={thickness}
              strokeDasharray={strokeDasharray}
              strokeDashoffset={strokeDashoffset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              className="transition-all duration-1000 ease-out"
            />
          );
        })}
        {total === 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="var(--color-pale)"
            strokeWidth={thickness}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[10px] uppercase font-bold text-[var(--color-muted)]">Total</span>
        <span className="text-[18px] font-bold text-[var(--color-dark)]">
          {total > 1000 ? `${(total / 1000).toFixed(1)}k` : total}
        </span>
      </div>
    </div>
  );
}

export function LineChart({ data, width = 600, height = 200 }: { data: LineData[], width?: number | string, height?: number }) {
  if (data.length < 2) {
    return (
      <div className="flex items-center justify-center h-full text-[var(--color-muted)] text-sm italic">
        Not enough data to display chart.
      </div>
    );
  }

  const maxAmount = Math.max(...data.map(d => d.amount), 1);
  const padding = 20;
  const chartHeight = height - padding * 2;
  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * 100;
    const y = 100 - (d.amount / maxAmount) * 100;
    return `${x},${y}`;
  }).join(' ');

  const pathData = `M ${data.map((d, i) => {
    const x = (i / (data.length - 1)) * 100;
    const y = 100 - (d.amount / maxAmount) * 100;
    return `${x} ${y}`;
  }).join(' L ')}`;

  return (
    <div className="w-full" style={{ height }}>
      <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        {/* Grid Lines */}
        <line x1="0" y1="25" x2="100" y2="25" stroke="var(--color-pale)" strokeWidth="0.1" />
        <line x1="0" y1="50" x2="100" y2="50" stroke="var(--color-pale)" strokeWidth="0.1" />
        <line x1="0" y1="75" x2="100" y2="75" stroke="var(--color-pale)" strokeWidth="0.1" />
        
        {/* Area */}
        <path
          d={`${pathData} L 100 100 L 0 100 Z`}
          fill="url(#chartGradient)"
          className="transition-all duration-1000 ease-out"
        />
        
        {/* Line */}
        <path
          d={pathData}
          fill="none"
          stroke="var(--color-tan)"
          strokeWidth="0.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-all duration-1000 ease-out"
        />

        <defs>
          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-tan)" stopOpacity="0.2" />
            <stop offset="100%" stopColor="var(--color-tan)" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
