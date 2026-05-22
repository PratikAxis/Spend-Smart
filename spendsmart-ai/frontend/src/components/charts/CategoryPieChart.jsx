import React from 'react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

const COLORS = {
  'Food': '#6c6fff',          // Indigo Accent
  'Entertainment': '#ff5f6d', // Coral-red
  'Travel': '#4facfe',        // Info blue
  'Shopping': '#e9b949',      // Golden yellow
  'Academics': '#2dd4a0',     // Teal-green
  'Rent/Hostel': '#a855f7',   // Purple
  'Allowance': '#2dd4a0',
  'Stipend': '#4facfe',
  'Miscellaneous': '#6b7280'  // Slate grey
};

const DEFAULT_COLORS = ['#6c6fff', '#ff5f6d', '#4facfe', '#e9b949', '#2dd4a0', '#a855f7', '#6b7280'];

const CategoryPieChart = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-textgrey bg-cardbg/40 rounded-2xl border border-bordergrey/30">
        No expense transactions this month.
      </div>
    );
  }

  // Filter out any income categories or 0 amounts
  const chartData = data
    .filter(item => item.amount > 0 && item.label !== 'Allowance' && item.label !== 'Stipend')
    .map(item => ({
      name: item.label,
      value: item.amount
    }));

  if (chartData.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-textgrey bg-cardbg/40 rounded-2xl border border-bordergrey/30">
        No expense data to display.
      </div>
    );
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const total = chartData.reduce((sum, item) => sum + item.value, 0);
      const val = payload[0].value;
      const percent = ((val / total) * 100).toFixed(1);
      return (
        <div className="bg-cardbg border border-bordergrey p-3 rounded-xl shadow-xl">
          <p className="text-xs text-textgrey font-medium mb-1">{payload[0].name}</p>
          <p className="text-sm font-bold text-white">₹{val.toLocaleString('en-IN')}</p>
          <p className="text-xs text-accent mt-0.5">{percent}% of total</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-64 w-full flex items-center justify-center">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            paddingAngle={3}
            dataKey="value"
          >
            {chartData.map((entry, index) => {
              const color = COLORS[entry.name] || DEFAULT_COLORS[index % DEFAULT_COLORS.length];
              return (
                <Cell 
                  key={`cell-${index}`} 
                  fill={color} 
                  stroke="#161920" 
                  strokeWidth={2}
                  className="transition-all duration-300 hover:opacity-85 focus:outline-none"
                />
              );
            })}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend 
            verticalAlign="bottom" 
            height={36} 
            iconSize={10} 
            iconType="circle"
            formatter={(value) => <span className="text-xs font-semibold text-textgrey hover:text-white transition-colors">{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default CategoryPieChart;
