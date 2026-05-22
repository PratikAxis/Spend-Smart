import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';

const ExpenseChart = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-textgrey bg-cardbg/40 rounded-2xl border border-bordergrey/30">
        No weekly spending recorded yet.
      </div>
    );
  }

  // Format tooltip currency values
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-cardbg border border-bordergrey p-3 rounded-xl shadow-xl">
          <p className="text-xs text-textgrey font-medium mb-1">{payload[0].payload.label}</p>
          <p className="text-sm font-bold text-accent">₹{payload[0].value.toLocaleString('en-IN')}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          <defs>
            <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6c6fff" stopOpacity={0.9}/>
              <stop offset="100%" stopColor="#4facfe" stopOpacity={0.3}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#232836" vertical={false} />
          <XAxis 
            dataKey="label" 
            stroke="#8a94a6" 
            fontSize={11}
            tickLine={false}
            axisLine={false}
            dy={8}
          />
          <YAxis 
            stroke="#8a94a6" 
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => `₹${value}`}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(35, 40, 54, 0.2)' }} />
          <Bar 
            dataKey="amount" 
            fill="url(#barGradient)"
            radius={[6, 6, 0, 0]}
            maxBarSize={45}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} className="transition-all duration-300 hover:opacity-85" />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ExpenseChart;
