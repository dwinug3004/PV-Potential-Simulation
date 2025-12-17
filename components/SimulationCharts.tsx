import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  ReferenceLine
} from 'recharts';
import { SimulationResult, DistributionPoint } from '../types';

interface ChartsProps {
  result: SimulationResult;
}

// Helper to generate normal distribution points
const generateNormalDistribution = (mean: number, stdDev: number): DistributionPoint[] => {
  const points: DistributionPoint[] = [];
  const minX = mean - 4 * stdDev;
  const maxX = mean + 4 * stdDev;
  const step = (maxX - minX) / 100;

  for (let x = minX; x <= maxX; x += step) {
    const exponent = -0.5 * Math.pow((x - mean) / stdDev, 2);
    const probability = (1 / (stdDev * Math.sqrt(2 * Math.PI))) * Math.exp(exponent);
    points.push({ production: x, probability });
  }
  return points;
};

export const MonthlyProductionChart: React.FC<{ data: any[] }> = ({ data }) => {
  return (
    <div className="h-80 w-full">
      <h3 className="text-sm font-semibold text-slate-500 mb-4 text-center">Average Monthly Production (kWh)</h3>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
          <Tooltip 
            cursor={{ fill: '#f1f5f9' }}
            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
          />
          <Bar dataKey="energy" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Energy (kWh)" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export const YearlyDistributionChart: React.FC<{ mean: number, stdDev: number }> = ({ mean, stdDev }) => {
  const data = useMemo(() => generateNormalDistribution(mean, stdDev), [mean, stdDev]);

  return (
    <div className="h-80 w-full">
      <h3 className="text-sm font-semibold text-slate-500 mb-4 text-center">Probability Distribution of Yearly Production</h3>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <defs>
            <linearGradient id="colorProb" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis 
            dataKey="production" 
            type="number" 
            domain={['auto', 'auto']} 
            tickFormatter={(val) => Math.round(val).toString()}
            label={{ value: 'Yearly kWh', position: 'insideBottom', offset: -5, fill: '#64748b', fontSize: 12 }}
            tick={{ fontSize: 12, fill: '#64748b' }}
          />
          <YAxis hide />
          <Tooltip 
            formatter={(value: number) => [value.toPrecision(3), "Probability Density"]}
            labelFormatter={(label: number) => `${Math.round(label)} kWh`}
            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
          />
          <Area type="monotone" dataKey="probability" stroke="#3b82f6" fillOpacity={1} fill="url(#colorProb)" />
          <ReferenceLine x={mean} stroke="#1e293b" strokeDasharray="3 3" label={{ position: 'top', value: 'Mean', fill: '#1e293b', fontSize: 12 }} />
        </AreaChart>
      </ResponsiveContainer>
      <div className="text-center text-xs text-slate-400 mt-2">
        Based on 10-year variability (μ={Math.round(mean)}, σ={Math.round(stdDev)})
      </div>
    </div>
  );
};