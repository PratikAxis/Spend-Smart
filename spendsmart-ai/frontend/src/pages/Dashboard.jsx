import React, { useEffect } from 'react';
import { useTransactions } from '../context/TransactionContext';
import { useAuth } from '../context/AuthContext';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Flame, 
  AlertTriangle, 
  Lightbulb, 
  ArrowRight,
  TrendingUp as TrendUpIcon,
  Sparkles,
  ArrowUpRight,
  ShieldAlert
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ExpenseChart from '../components/charts/ExpenseChart';
import CategoryPieChart from '../components/charts/CategoryPieChart';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { 
    summary, 
    trends, 
    fetchSummary, 
    fetchTrends,
    loadingSummary,
    loadingTrends
  } = useTransactions();

  useEffect(() => {
    fetchSummary();
    fetchTrends();
  }, [fetchSummary, fetchTrends]);

  // Loading state skeleton
  if (loadingSummary || loadingTrends || !summary || !trends) {
    return (
      <div className="space-y-6 text-white animate-pulse">
        <div className="flex justify-between items-center">
          <div className="h-8 w-48 bg-cardbg rounded-xl"></div>
          <div className="h-10 w-24 bg-cardbg rounded-xl"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 bg-cardbg rounded-2xl border border-bordergrey/40"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 h-80 bg-cardbg rounded-2xl border border-bordergrey/40"></div>
          <div className="h-80 bg-cardbg rounded-2xl border border-bordergrey/40"></div>
        </div>
      </div>
    );
  }

  const { 
    total_balance, 
    total_income, 
    total_expense, 
    monthly_budget, 
    saving_goal, 
    savings_streak, 
    financial_health, 
    recent_transactions,
    recommendations 
  } = summary;

  // Format budget completion percentage
  const budgetPercent = monthly_budget > 0 ? Math.min(100, Math.round((total_expense / monthly_budget) * 100)) : 0;
  const isBudgetExceeded = total_expense > monthly_budget;

  return (
    <div className="space-y-6 text-white">
      
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            Namaste, {user?.name}!
          </h1>
          <p className="text-textgrey text-sm mt-1">Here is your live student spending metrics and AI advisory.</p>
        </div>
        
        {/* Savings Streak Milestone */}
        <div className="flex items-center gap-2.5 px-4 py-2 bg-gradient-to-r from-orange-500/10 to-amber-500/10 border border-orange-500/20 rounded-2xl">
          <Flame className="h-5 w-5 text-orange-500 animate-bounce" />
          <div>
            <p className="text-[10px] text-textgrey font-bold uppercase tracking-widest leading-none">Savings Streak</p>
            <p className="text-sm font-extrabold text-orange-400 mt-0.5">{savings_streak} Months Active</p>
          </div>
        </div>
      </div>

      {/* --- STAT CARDS --- */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        
        {/* Net Balance Card */}
        <div className="bg-cardbg border border-bordergrey/80 rounded-2xl p-5 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 h-16 w-16 bg-accent/5 rounded-bl-full transition-all group-hover:scale-110" />
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-textgrey uppercase tracking-wider">Net Balance</span>
            <Wallet className="h-5 w-5 text-accent" />
          </div>
          <h3 className="text-2xl font-bold mt-4">₹{total_balance.toLocaleString('en-IN')}</h3>
          <p className="text-[11px] text-textgrey mt-2">Current wallet and UPI total</p>
        </div>

        {/* Income Card */}
        <div className="bg-cardbg border border-bordergrey/80 rounded-2xl p-5 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 h-16 w-16 bg-successGreen/5 rounded-bl-full transition-all group-hover:scale-110" />
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-textgrey uppercase tracking-wider">Income This Month</span>
            <TrendingUp className="h-5 w-5 text-successGreen" />
          </div>
          <h3 className="text-2xl font-bold mt-4 text-successGreen">₹{total_income.toLocaleString('en-IN')}</h3>
          <p className="text-[11px] text-textgrey mt-2">Pocket money + stipend</p>
        </div>

        {/* Expense Card */}
        <div className="bg-cardbg border border-bordergrey/80 rounded-2xl p-5 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 h-16 w-16 bg-dangerRed/5 rounded-bl-full transition-all group-hover:scale-110" />
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-textgrey uppercase tracking-wider">Expenses This Month</span>
            <TrendingDown className="h-5 w-5 text-dangerRed" />
          </div>
          <h3 className={`text-2xl font-bold mt-4 ${isBudgetExceeded ? 'text-dangerRed' : 'text-white'}`}>
            ₹{total_expense.toLocaleString('en-IN')}
          </h3>
          <div className="w-full bg-darkbg h-1 rounded-full mt-3 overflow-hidden">
            <div 
              className={`h-full rounded-full transition-all duration-500 ${isBudgetExceeded ? 'bg-dangerRed' : 'bg-accent'}`}
              style={{ width: `${budgetPercent}%` }}
            />
          </div>
        </div>

        {/* Financial Health Meter */}
        <div className="bg-cardbg border border-bordergrey/80 rounded-2xl p-5 shadow-lg flex items-center justify-between relative overflow-hidden">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-textgrey uppercase tracking-wider block">Financial Health</span>
            <span className="text-2xl font-extrabold block" style={{ color: financial_health.color }}>
              {financial_health.score}
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full inline-block" style={{ backgroundColor: `${financial_health.color}20`, color: financial_health.color }}>
              {financial_health.status} Status
            </span>
          </div>
          
          {/* Health Gauge Visualizer */}
          <div className="relative h-16 w-16 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="32" cy="32" r="26" stroke="#232836" strokeWidth="4" fill="transparent" />
              <circle 
                cx="32" 
                cy="32" 
                r="26" 
                stroke={financial_health.color} 
                strokeWidth="4" 
                fill="transparent" 
                strokeDasharray="163.3"
                strokeDashoffset={163.3 - (163.3 * financial_health.score) / 100}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-out"
              />
            </svg>
            <span className="absolute text-xs font-extrabold" style={{ color: financial_health.color }}>
              {financial_health.score}%
            </span>
          </div>
        </div>
      </div>

      {/* --- CHARTS SECTION --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Weekly Spending Graph */}
        <div className="lg:col-span-2 bg-cardbg border border-bordergrey/80 rounded-2xl p-6 shadow-md">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="font-bold text-md text-white">Weekly Expenses</h2>
              <p className="text-xs text-textgrey mt-0.5">Tracking aggregate spends across the past 4 weeks</p>
            </div>
            <span className="text-xs text-accent font-semibold flex items-center gap-1">
              Active Billing
            </span>
          </div>
          <ExpenseChart data={trends.weekly_trends} />
        </div>

        {/* Category Allocation Pie */}
        <div className="bg-cardbg border border-bordergrey/80 rounded-2xl p-6 shadow-md">
          <h2 className="font-bold text-md text-white mb-1">Expenses by Category</h2>
          <p className="text-xs text-textgrey mb-4">Percentage allocation of monthly student allowance</p>
          <CategoryPieChart data={trends.category_spending} />
        </div>
      </div>

      {/* --- AI RECOMMENDATIONS & TRANSACTIONS --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* AI Recommendations */}
        <div className="bg-cardbg border border-bordergrey/80 rounded-2xl p-6 shadow-md flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-5 w-5 text-accent animate-pulse" />
            <h2 className="font-bold text-md text-white">AI Financial Advisory</h2>
          </div>
          
          <div className="flex-1 space-y-4">
            {recommendations && recommendations.length > 0 ? (
              recommendations.slice(0, 3).map((rec, i) => (
                <div key={i} className="p-3 bg-darkbg/50 border border-bordergrey/50 rounded-xl space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-accent uppercase tracking-wider">{rec.category}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      rec.impact === 'High' 
                        ? 'bg-dangerRed/10 text-dangerRed' 
                        : rec.impact === 'Medium' 
                        ? 'bg-amber-500/10 text-amber-500' 
                        : 'bg-infoBlue/10 text-infoBlue'
                    }`}>
                      {rec.impact} Impact
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-white mt-1">{rec.title}</h4>
                  <p className="text-[11px] text-textgrey leading-relaxed">{rec.description}</p>
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-textgrey p-6">
                <Lightbulb className="h-10 w-10 text-bordergrey mb-2" />
                <p className="text-xs">No active recommendations. Spend a little or add items to trigger tips.</p>
              </div>
            )}
          </div>
          
          <button 
            onClick={() => navigate('/ai-advisor')}
            className="w-full mt-4 py-2 bg-accent/10 border border-accent/20 hover:bg-accent/20 text-accent font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all"
          >
            Chat with SpendSmart AI
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        {/* Recent Transactions List */}
        <div className="lg:col-span-2 bg-cardbg border border-bordergrey/80 rounded-2xl p-6 shadow-md flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-bold text-md text-white">Recent Transactions</h2>
            <button 
              onClick={() => navigate('/transactions')}
              className="text-xs text-accent hover:underline flex items-center gap-1 font-semibold"
            >
              View Statement
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
          
          <div className="flex-1 space-y-3">
            {recent_transactions && recent_transactions.length > 0 ? (
              recent_transactions.map((txn) => {
                const isExpense = txn.type === 'expense';
                return (
                  <div 
                    key={txn.id} 
                    className="flex justify-between items-center p-3 bg-darkbg/35 border border-bordergrey/40 hover:border-bordergrey/90 rounded-xl transition-all"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                        isExpense 
                          ? 'bg-dangerRed/10 text-dangerRed' 
                          : 'bg-successGreen/10 text-successGreen'
                      }`}>
                        {txn.category.charAt(0)}
                      </div>
                      <div className="overflow-hidden">
                        <p className="text-xs font-bold truncate text-white">{txn.notes || txn.category}</p>
                        <p className="text-[10px] text-textgrey mt-0.5">{txn.date}</p>
                      </div>
                    </div>
                    
                    <div className="text-right flex items-center gap-2 flex-shrink-0">
                      {txn.is_anomaly && (
                        <span className="flex items-center gap-0.5 bg-dangerRed/10 text-dangerRed text-[9px] font-extrabold px-1.5 py-0.5 rounded border border-dangerRed/20 animate-pulse">
                          <ShieldAlert className="h-2.5 w-2.5" />
                          Impulse Buy
                        </span>
                      )}
                      <span className={`text-xs font-extrabold ${isExpense ? 'text-dangerRed' : 'text-successGreen'}`}>
                        {isExpense ? '-' : '+'}₹{txn.amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-textgrey py-12">
                <AlertTriangle className="h-10 w-10 text-bordergrey mb-2" />
                <p className="text-xs">No transactions recorded yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>
      
    </div>
  );
};

export default Dashboard;
