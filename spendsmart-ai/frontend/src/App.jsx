import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TransactionProvider, useTransactions } from './context/TransactionContext';
import Layout from './components/layout/Layout';
import TransactionForm from './components/forms/TransactionForm';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Analytics from './pages/Analytics';
import AIAdvisor from './pages/AIAdvisor';
import Settings from './pages/Settings';
import Rewards from './pages/Rewards';
import Login from './pages/Login';
import Register from './pages/Register';
import { X, Sparkles, AlertCircle } from 'lucide-react';

// Route Protector Wrapper
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-darkbg text-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 border-4 border-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-textgrey font-bold uppercase tracking-widest">Initializing Session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

const AppContent = () => {
  const { user } = useAuth();
  const { addTransaction } = useTransactions();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [anomalyNotification, setAnomalyNotification] = useState(null);

  const handleQuickAddSubmit = async (txnData) => {
    const result = await addTransaction(txnData);
    if (result.success) {
      setQuickAddOpen(false);
      if (result.isAnomaly) {
        setAnomalyNotification({
          amount: txnData.amount,
          category: txnData.category,
          notes: txnData.notes
        });
        setTimeout(() => setAnomalyNotification(null), 5000);
      }
    }
    return result;
  };

  return (
    <>
      {user ? (
        <Layout onOpenQuickAdd={() => setQuickAddOpen(true)}>
          <Routes>
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/transactions" element={<ProtectedRoute><Transactions /></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
            <Route path="/ai-advisor" element={<ProtectedRoute><AIAdvisor /></ProtectedRoute>} />
            <Route path="/rewards" element={<ProtectedRoute><Rewards /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      ) : (
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      )}

      {/* --- QUICK ADD TRANSACTION OVERLAY PANEL --- */}
      {quickAddOpen && (
        <div className="fixed inset-0 bg-darkbg/80 backdrop-blur-md flex items-center justify-center p-6 z-50 animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-cardbg border border-bordergrey/85 rounded-3xl p-6 shadow-2xl space-y-4 relative">
            <button
              onClick={() => setQuickAddOpen(false)}
              className="absolute top-4 right-4 text-textgrey hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-1.5">
                Log New Transaction
                <Sparkles className="h-4.5 w-4.5 text-accent" />
              </h3>
              <p className="text-xs text-textgrey mt-0.5">Record immediate student expense or pocket allowance.</p>
            </div>
            <TransactionForm onSubmit={handleQuickAddSubmit} onClose={() => setQuickAddOpen(false)} />
          </div>
        </div>
      )}

      {/* --- FLOATING ANOMALY WARNING BANNER --- */}
      {anomalyNotification && (
        <div className="fixed bottom-6 right-6 max-w-sm bg-dangerRed/10 border-2 border-dangerRed/30 backdrop-blur-md rounded-2xl p-4 shadow-xl z-50 animate-in slide-in-from-bottom duration-300">
          <div className="flex gap-3">
            <AlertCircle className="h-6 w-6 text-dangerRed flex-shrink-0" />
            <div className="space-y-1">
              <h4 className="text-xs font-black text-dangerRed uppercase tracking-wide">Impulse Buy Warning!</h4>
              <p className="text-[11px] text-white leading-tight">
                Your spend of ₹{anomalyNotification.amount} on '{anomalyNotification.notes || anomalyNotification.category}' was flagged as an anomaly. Check AI Analytics for details.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const AuthenticatedProviders = () => {
  const { user } = useAuth();
  return (
    <TransactionProvider key={user?.id ?? 'anonymous'}>
      <AppContent />
    </TransactionProvider>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <AuthenticatedProviders />
      </AuthProvider>
    </Router>
  );
}

export default App;
