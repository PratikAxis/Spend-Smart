import React from 'react';
import {
  ComposedChart,
  Line,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';

const ForecastChart = ({ monthlyComparison, forecastValue }) => {
  if (!monthlyComparison || monthlyComparison.length === 0) {
    return (
      <div className="h-72 flex items-center justify-center text-textgrey bg-cardbg/40 rounded-2xl border border-bordergrey/30">
        Waiting for sufficient historical data (minimum 2 months required).
      </div>
    );
  }

  // Build chart dataset combining historical data and forecast projection
  const data = monthlyComparison.map(item => ({
    name: item.month,
    income: item.income,
    expense: item.expense,
    type: 'historical'
  }));

  // Find next month label
  let nextMonthLabel = 'Forecast';
  if (data.length > 0) {
    const lastMonthStr = data[data.length - 1].name; // YYYY-MM
    try {
      const parts = lastMonthStr.split('-');
      const year = parseInt(parts[0]);
      const month = parseInt(parts[1]);
      const nextDate = new Date(year, month, 1); // Date handles overflow correctly (month 12 -> month 1 next year)
      const nextMonthStr = nextDate.toLocaleString('default', { month: 'short', year: '2-digit' });
      nextMonthLabel = `${nextMonthStr} (Proj)`;
    } catch (e) {
      nextMonthLabel = 'Next Month (Proj)';
    }
  }

  // Format historical labels
  const formattedData = data.map(item => {
    try {
      const parts = item.name.split('-');
      const date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, 1);
      return {
        ...item,
        label: date.toLocaleString('default', { month: 'short' })
      };
    } catch (e) {
      return { ...item, label: item.name };
    }
  });

  // Append forecasted data point
  if (forecastValue > 0) {
    // Expense is set, but income is unknown for forecast
    formattedData.push({
      label: nextMonthLabel,
      expense: forecastValue,
      type: 'forecast'
    });
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const p = payload[0].payload;
      const isProj = p.type === 'forecast';
      return (
        <div className="bg-cardbg border border-bordergrey p-4 rounded-xl shadow-xl space-y-1">
          <p className="text-xs font-semibold text-textgrey uppercase tracking-wide">
            {isProj ? 'ML Spending Forecast' : `Actuals: ${p.label}`}
          </p>
          <div className="border-t border-bordergrey/40 my-1 pt-1 space-y-0.5">
            {!isProj && p.income > 0 && (
              <p className="text-xs text-successGreen flex justify-between gap-4">
                <span>Allowance/Income:</span> 
                <span className="font-bold">₹{p.income.toLocaleString('en-IN')}</span>
              </p>
            )}
            <p className={`text-xs flex justify-between gap-4 ${isProj ? 'text-accent font-semibold' : 'text-dangerRed'}`}>
              <span>{isProj ? 'Forecasted Spend:' : 'Expenses:'}</span> 
              <span className="font-bold">₹{p.expense.toLocaleString('en-IN')}</span>
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={formattedData}
          margin={{ top: 15, right: 10, left: -20, bottom: 0 }}
        >
          <defs>
            <linearGradient id="areaIncome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2dd4a0" stopOpacity={0.25}/>
              <stop offset="95%" stopColor="#2dd4a0" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="areaExpense" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ff5f6d" stopOpacity={0.25}/>
              <stop offset="95%" stopColor="#ff5f6d" stopOpacity={0}/>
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
          <Tooltip content={<CustomTooltip />} />
          <Legend 
            verticalAlign="top" 
            height={36} 
            iconSize={10} 
            iconType="circle"
            formatter={(value) => <span className="text-xs font-semibold text-textgrey">{value}</span>}
          />
          
          {/* Income Area */}
          <Area 
            name="Income/Pocket Money" 
            type="monotone" 
            dataKey="income" 
            fill="url(#areaIncome)" 
            stroke="#2dd4a0" 
            strokeWidth={1.5}
            dot={{ r: 3, stroke: '#2dd4a0', strokeWidth: 1.5, fill: '#0d0f14' }}
            connectNulls
          />
          
          {/* Expense Area for historical */}
          <Area 
            name="Monthly Expenses" 
            type="monotone" 
            dataKey="expense" 
            fill="url(#areaExpense)" 
            stroke="#ff5f6d" 
            strokeWidth={1.5}
            dot={{ r: 3, stroke: '#ff5f6d', strokeWidth: 1.5, fill: '#0d0f14' }}
            connectNulls
          />

          {/* Reference line showing forecast project endpoint */}
          {forecastValue > 0 && (
            <ReferenceLine 
              x={nextMonthLabel} 
              stroke="#6c6fff" 
              strokeDasharray="4 4" 
              label={{ value: 'ML Target', position: 'top', fill: '#6c6fff', fontSize: 10, fontWeight: 'bold' }} 
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ForecastChart;
