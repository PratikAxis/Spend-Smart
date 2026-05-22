import React, { useEffect } from 'react';
import { useTransactions } from '../context/TransactionContext';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import { 
  TrendingUp, 
  ShieldAlert, 
  Calendar, 
  Percent, 
  Sparkles,
  Info,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import ForecastChart from '../components/charts/ForecastChart';

const Analytics = () => {
  const { 
    predictions, 
    trends, 
    fetchPredictions, 
    fetchTrends,
    loadingPredictions,
    loadingTrends 
  } = useTransactions();

  useEffect(() => {
    fetchPredictions();
    fetchTrends();
  }, [fetchPredictions, fetchTrends]);

  // Loading state skeleton
  if (loadingPredictions || loadingTrends || !predictions || !trends) {
    return (
      <div className="space-y-6 text-white animate-pulse">
        <div className="h-8 w-48 bg-cardbg rounded-xl"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-32 bg-cardbg rounded-2xl"></div>
          <div className="h-32 bg-cardbg rounded-2xl"></div>
          <div className="h-32 bg-cardbg rounded-2xl"></div>
        </div>
        <div className="h-80 bg-cardbg rounded-2xl border border-bordergrey/40"></div>
      </div>
    );
  }

  const { forecast_total_spend, predicted_category_spend, detected_anomalies } = predictions;
  const { monthly_comparison } = trends;

  // Calculate historical monthly average
  const histExpenses = monthly_comparison.map(m => m.expense);
  const averageMonthlySpend = histExpenses.length > 0 ? Math.round(histExpenses.reduce((a, b) => a + b, 0) / histExpenses.length) : 0;
  
  // Percent increase/decrease calculation
  const difference = forecast_total_spend - averageMonthlySpend;
  const percentChange = averageMonthlySpend > 0 ? ((difference / averageMonthlySpend) * 100).toFixed(1) : 0;
  const isIncrease = difference > 0;

  return (
    <div className="space-y-6 text-white font-sans">
      
      {/* Title Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">AI Forecasting & Trends</h1>
        <p className="text-sm text-textgrey mt-1">Machine learning predictive analysis of student spending patterns.</p>
      </div>

      {/* --- QUICK PREDICTION STATS --- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Next Month Predicted Spend */}
        <div className="bg-cardbg border border-bordergrey/80 rounded-2xl p-5 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 h-16 w-16 bg-accent/5 rounded-bl-full" />
          <span className="text-xs font-semibold text-textgrey uppercase tracking-wider block">ML Next Month Forecast</span>
          <span className="text-2xl font-black text-accent mt-3 block">₹{forecast_total_spend.toLocaleString('en-IN')}</span>
          <div className="flex items-center gap-1.5 mt-2">
            <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
              isIncrease 
                ? 'bg-dangerRed/10 text-dangerRed' 
                : 'bg-successGreen/10 text-successGreen'
            }`}>
              {isIncrease ? '↑' : '↓'} {Math.abs(percentChange)}%
            </span>
            <span className="text-[10px] text-textgrey">vs student monthly average</span>
          </div>
        </div>

        {/* Average Monthly Spend */}
        <div className="bg-cardbg border border-bordergrey/80 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <span className="text-xs font-semibold text-textgrey uppercase tracking-wider block">Student Monthly Average</span>
          <span className="text-2xl font-black text-white mt-3 block">₹{averageMonthlySpend.toLocaleString('en-IN')}</span>
          <p className="text-[10px] text-textgrey mt-2">Calculated from historical ledger baseline</p>
        </div>

        {/* Anomaly Detections Count */}
        <div className="bg-cardbg border border-bordergrey/80 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <span className="text-xs font-semibold text-textgrey uppercase tracking-wider block">Flagged Impulse Spends</span>
          <span className={`text-2xl font-black mt-3 block ${
            detected_anomalies.length > 0 ? 'text-dangerRed' : 'text-successGreen'
          }`}>
            {detected_anomalies.length} Transactions
          </span>
          <p className="text-[10px] text-textgrey mt-2">Identified by Isolation Forest model</p>
        </div>
      </div>

      {/* --- FORECAST GRAPH PANEL --- */}
      <div className="bg-cardbg border border-bordergrey/80 rounded-2xl p-6 shadow-md">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="font-bold text-md text-white">Monthly Comparison & Forecast</h2>
            <p className="text-xs text-textgrey mt-0.5">Historical monthly aggregates combined with ML prediction trendline</p>
          </div>
          <div className="flex items-center gap-1 px-3 py-1 bg-accent/10 border border-accent/20 rounded-xl">
            <Sparkles className="h-3.5 w-3.5 text-accent animate-pulse" />
            <span className="text-[10px] font-bold text-accent uppercase tracking-wider">AI Forecast Active</span>
          </div>
        </div>
        <ForecastChart monthlyComparison={monthly_comparison} forecastValue={forecast_total_spend} />
      </div>

      {/* --- CATEGORY PREDICTIONS & ANOMALIES --- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Predicted Spend by Category */}
        <div className="bg-cardbg border border-bordergrey/80 rounded-2xl p-6 shadow-md">
          <h2 className="font-bold text-md text-white mb-1">Predicted Category Spending</h2>
          <p className="text-xs text-textgrey mb-6">Random Forest regression estimate for category spending limits</p>
          
          <div className="space-y-4">
            {predicted_category_spend.map((item, idx) => (
              <div key={idx} className="space-y-2">
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-white">{item.label}</span>
                  <span className="text-accent">₹{item.amount.toLocaleString('en-IN')} Limit</span>
                </div>
                <div className="w-full bg-darkbg h-2 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-accent to-infoBlue rounded-full" 
                    style={{ width: `${Math.min(100, (item.amount / forecast_total_spend) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Anomalous Spends Ledger */}
        <div className="bg-cardbg border border-bordergrey/80 rounded-2xl p-6 shadow-md flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="font-bold text-md text-white">Anomalous / Impulse Transaction Log</h2>
              <p className="text-xs text-textgrey mt-0.5">Purchases deviating from your typical student spending profile</p>
            </div>
            <ShieldAlert className="h-5 w-5 text-dangerRed animate-bounce" />
          </div>

          <div className="flex-1 overflow-y-auto max-h-[300px] space-y-3 pr-1">
            {detected_anomalies.length > 0 ? (
              detected_anomalies.map((txn) => (
                <div 
                  key={txn.id}
                  className="p-3.5 bg-darkbg/45 border border-dangerRed/10 hover:border-dangerRed/30 rounded-xl flex justify-between items-center gap-4 transition-all"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-white leading-none">{txn.notes || txn.category}</p>
                    <p className="text-[10px] text-textgrey flex items-center gap-1.5 mt-0.5">
                      <span className="text-accent font-bold uppercase">{txn.category}</span>
                      <span>•</span>
                      <span>{txn.date}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-black text-dangerRed block">₹{txn.amount.toLocaleString('en-IN')}</span>
                    <span className="text-[9px] font-bold text-dangerRed bg-dangerRed/10 border border-dangerRed/20 px-1.5 py-0.5 rounded mt-1 inline-block">
                      Impulse Buy
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-textgrey py-12">
                <CheckCircle2 className="h-10 w-10 text-successGreen mb-2" />
                <h4 className="text-xs font-bold text-white">All Clear!</h4>
                <p className="text-[10px] text-textgrey mt-0.5">No impulse purchases detected in your transaction history.</p>
              </div>
            )}
          </div>
        </div>
      </div>
      
    </div>
  );
};

export default Analytics;
