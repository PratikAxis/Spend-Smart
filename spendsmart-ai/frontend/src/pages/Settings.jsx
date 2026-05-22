import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTransactions } from '../context/TransactionContext';
import { 
  User, 
  Mail, 
  PiggyBank, 
  Target, 
  CheckCircle, 
  Loader2, 
  UserCog 
} from 'lucide-react';

const Settings = () => {
  const { user, updateProfile } = useAuth();
  const { fetchSummary } = useTransactions();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [budget, setBudget] = useState('');
  const [savingsGoal, setSavingsGoal] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  // Hydrate fields on mount / user change
  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
      setBudget(user.monthly_budget.toString());
      setSavingsGoal(user.saving_goal.toString());
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });

    const numBudget = parseFloat(budget);
    const numGoal = parseFloat(savingsGoal);

    if (isNaN(numBudget) || numBudget < 0) {
      setMsg({ type: 'error', text: 'Please enter a valid monthly budget.' });
      return;
    }

    if (isNaN(numGoal) || numGoal < 0) {
      setMsg({ type: 'error', text: 'Please enter a valid monthly savings goal.' });
      return;
    }

    setLoading(true);
    const result = await updateProfile({
      name,
      email,
      monthly_budget: numBudget,
      saving_goal: numGoal
    });
    setLoading(false);

    if (result.success) {
      setMsg({ type: 'success', text: 'Settings and financial goals updated successfully!' });
      // Refresh dashboard summary
      fetchSummary();
    } else {
      setMsg({ type: 'error', text: result.error || 'Failed to update settings.' });
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 text-white font-sans">
      
      {/* Title Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
          Profile & Financial Goals
          <UserCog className="h-6 w-6 text-accent" />
        </h1>
        <p className="text-sm text-textgrey mt-1">Configure your monthly student budget limit and saving target.</p>
      </div>

      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold border ${
          msg.type === 'success' 
            ? 'bg-successGreen/15 border-successGreen/30 text-successGreen' 
            : 'bg-dangerRed/15 border-dangerRed/30 text-dangerRed'
        }`}>
          {msg.text}
        </div>
      )}

      {/* Main Card Panel */}
      <div className="bg-cardbg border border-bordergrey/80 rounded-3xl p-6 shadow-xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-textgrey uppercase tracking-wider mb-2">Full Name</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-textgrey" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Rahul Sharma"
                  className="w-full bg-darkbg border border-bordergrey focus:border-accent rounded-xl py-2.5 pl-11 pr-4 text-xs text-white placeholder-bordergrey focus:outline-none"
                  required
                />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-semibold text-textgrey uppercase tracking-wider mb-2">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-textgrey" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rahul@college.edu"
                  className="w-full bg-darkbg border border-bordergrey focus:border-accent rounded-xl py-2.5 pl-11 pr-4 text-xs text-white placeholder-bordergrey focus:outline-none"
                  required
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Monthly Budget */}
            <div>
              <label className="block text-xs font-semibold text-textgrey uppercase tracking-wider mb-2">Monthly Budget (Pocket Money)</label>
              <div className="relative">
                <Target className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-accent" />
                <span className="absolute left-10 top-1/2 -translate-y-1/2 text-xs font-bold text-textgrey">₹</span>
                <input
                  type="number"
                  step="any"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="e.g. 10000"
                  className="w-full bg-darkbg border border-bordergrey focus:border-accent rounded-xl py-2.5 pl-14 pr-4 text-xs text-white placeholder-bordergrey focus:outline-none font-bold"
                  required
                />
              </div>
              <span className="text-[10px] text-textgrey mt-1 block">Maximum target expense threshold per month.</span>
            </div>

            {/* Savings Goal */}
            <div>
              <label className="block text-xs font-semibold text-textgrey uppercase tracking-wider mb-2">Monthly Savings Goal</label>
              <div className="relative">
                <PiggyBank className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-successGreen" />
                <span className="absolute left-10 top-1/2 -translate-y-1/2 text-xs font-bold text-textgrey">₹</span>
                <input
                  type="number"
                  step="any"
                  value={savingsGoal}
                  onChange={(e) => setSavingsGoal(e.target.value)}
                  placeholder="e.g. 2000"
                  className="w-full bg-darkbg border border-bordergrey focus:border-accent rounded-xl py-2.5 pl-14 pr-4 text-xs text-white placeholder-bordergrey focus:outline-none font-bold"
                  required
                />
              </div>
              <span className="text-[10px] text-textgrey mt-1 block">Target amount you want to save from your budget.</span>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-accent to-infoBlue hover:opacity-95 text-white font-bold rounded-xl text-xs shadow-md flex items-center justify-center gap-2 mt-4"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Updating Parameters...
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4" />
                Save Changes & Goals
              </>
            )}
          </button>
        </form>
      </div>
      
    </div>
  );
};

export default Settings;
