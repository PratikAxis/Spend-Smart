import { createContext, useState, useContext, useCallback } from 'react';
import api from '../services/api';

const TransactionContext = createContext(null);

export const TransactionProvider = ({ children }) => {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [predictions, setPredictions] = useState(null);
  const [trends, setTrends] = useState(null);
  
  const [loadingTransactions, setLoadingTransactions] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [loadingPredictions, setLoadingPredictions] = useState(false);
  const [loadingTrends, setLoadingTrends] = useState(false);

  const fetchSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const response = await api.get('/analytics/summary');
      setSummary(response.data);
    } catch (error) {
      console.error('Failed to fetch summary stats:', error);
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  const fetchTransactions = useCallback(async (filters = {}) => {
    setLoadingTransactions(true);
    try {
      const response = await api.get('/transactions', { params: filters });
      setTransactions(response.data);
    } catch (error) {
      console.error('Failed to fetch transactions:', error);
    } finally {
      setLoadingTransactions(false);
    }
  }, []);

  const fetchPredictions = useCallback(async () => {
    setLoadingPredictions(true);
    try {
      const response = await api.get('/analytics/predictions');
      setPredictions(response.data);
    } catch (error) {
      console.error('Failed to fetch predictions:', error);
    } finally {
      setLoadingPredictions(false);
    }
  }, []);

  const fetchTrends = useCallback(async () => {
    setLoadingTrends(true);
    try {
      const response = await api.get('/analytics/trends');
      setTrends(response.data);
    } catch (error) {
      console.error('Failed to fetch spending trends:', error);
    } finally {
      setLoadingTrends(false);
    }
  }, []);

  const addTransaction = async (txnData) => {
    try {
      const response = await api.post('/transactions', txnData);
      // Insert new transaction at start of lists
      setTransactions((prev) => [response.data, ...prev]);
      
      // Re-fetch calculations to keep everything synced
      fetchSummary();
      fetchTrends();
      fetchPredictions();
      return { success: true, isAnomaly: response.data.is_anomaly };
    } catch (error) {
      console.error('Failed to add transaction:', error);
      return { success: false, error: error.response?.data?.detail || 'Failed to add transaction' };
    }
  };

  const deleteTransaction = async (id) => {
    try {
      await api.delete(`/transactions/${id}`);
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      
      // Sync analytics
      fetchSummary();
      fetchTrends();
      fetchPredictions();
      return { success: true };
    } catch (error) {
      console.error('Failed to delete transaction:', error);
      return { success: false, error: 'Failed to delete transaction' };
    }
  };

  const importCSV = async (file) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await api.post('/transactions/import', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      setTransactions((prev) => [...response.data, ...prev]);
      
      // Refresh analytics
      fetchSummary();
      fetchTrends();
      fetchPredictions();
      return { success: true, count: response.data.length };
    } catch (error) {
      console.error('CSV import failed:', error);
      return { success: false, error: error.response?.data?.detail || 'CSV parse or import error' };
    }
  };

  return (
    <TransactionContext.Provider
      value={{
        transactions,
        summary,
        predictions,
        trends,
        loadingTransactions,
        loadingSummary,
        loadingPredictions,
        loadingTrends,
        fetchSummary,
        fetchTransactions,
        fetchPredictions,
        fetchTrends,
        addTransaction,
        deleteTransaction,
        importCSV,
      }}
    >
      {children}
    </TransactionContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useTransactions = () => useContext(TransactionContext);
