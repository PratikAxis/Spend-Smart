import { useEffect, useState } from 'react';
import { useTransactions } from '../context/TransactionContext';
import api from '../services/api';
import { 
  Search, 
  Trash2, 
  FileSpreadsheet, 
  FileText, 
  Upload, 
  X,
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Info,
  Loader2
} from 'lucide-react';

const CATEGORIES = ['Food', 'Rent/Hostel', 'Entertainment', 'Travel', 'Shopping', 'Academics', 'Allowance', 'Stipend', 'Miscellaneous'];

const Transactions = () => {
  const { 
    transactions, 
    fetchTransactions, 
    deleteTransaction, 
    importCSV,
    loadingTransactions 
  } = useTransactions();

  // Filters State
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // CSV Modal State
  const [csvFile, setCsvFile] = useState(null);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvLoading, setCsvLoading] = useState(false);
  const [csvMsg, setCsvMsg] = useState({ type: '', text: '' });

  // Get active filters object
  const getActiveFilters = () => {
    const filters = {};
    if (search) filters.search = search;
    if (type) filters.type = type;
    if (category) filters.category = category;
    if (startDate) filters.start_date = startDate;
    if (endDate) filters.end_date = endDate;
    return filters;
  };

  useEffect(() => {
    fetchTransactions(getActiveFilters());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, category, startDate, endDate, fetchTransactions]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchTransactions(getActiveFilters());
  };

  const handleClearFilters = () => {
    setSearch('');
    setType('');
    setCategory('');
    setStartDate('');
    setEndDate('');
    fetchTransactions({});
  };

  // Secure export handler that attaches authorization tokens
  const handleExport = async (format) => {
    try {
      const response = await api.get(`/export/${format}`, {
        params: getActiveFilters(),
        responseType: 'blob'
      });
      
      const fileExt = format === 'excel' ? 'xlsx' : 'pdf';
      const contentType = format === 'excel' 
        ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
        : 'application/pdf';
        
      const blob = new Blob([response.data], { type: contentType });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `spendsmart_statement_${new Date().toISOString().split('T')[0]}.${fileExt}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(`Export to ${format} failed:`, error);
      alert(`Failed to export statement as ${format.toUpperCase()}. Please try again.`);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this transaction? This will adjust your dashboard stats.")) {
      await deleteTransaction(id);
    }
  };

  const handleCsvUpload = async (e) => {
    e.preventDefault();
    if (!csvFile) {
      setCsvMsg({ type: 'error', text: 'Please select a CSV file first.' });
      return;
    }

    setCsvLoading(true);
    setCsvMsg({ type: '', text: '' });
    
    const result = await importCSV(csvFile);
    setCsvLoading(false);

    if (result.success) {
      setCsvMsg({ type: 'success', text: `Successfully imported ${result.count} transactions!` });
      setCsvFile(null);
      // Refresh transaction list
      fetchTransactions(getActiveFilters());
      setTimeout(() => {
        setCsvModalOpen(false);
        setCsvMsg({ type: '', text: '' });
      }, 2000);
    } else {
      setCsvMsg({ type: 'error', text: result.error || 'Failed to import CSV file. Check format.' });
    }
  };

  return (
    <div className="space-y-6 text-white font-sans">
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Statement Ledger</h1>
          <p className="text-sm text-textgrey mt-1">Review, search, and export your entire transaction history.</p>
        </div>
        
        {/* Export & Import actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setCsvModalOpen(true)}
            className="px-3.5 py-2 bg-cardbg hover:bg-bordergrey/80 border border-bordergrey/80 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <Upload className="h-4 w-4 text-textgrey" />
            CSV Import
          </button>
          
          <button
            onClick={() => handleExport('excel')}
            className="px-3.5 py-2 bg-cardbg hover:bg-bordergrey/80 border border-bordergrey/80 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all text-successGreen"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Excel Statement
          </button>
          
          <button
            onClick={() => handleExport('pdf')}
            className="px-3.5 py-2 bg-cardbg hover:bg-bordergrey/80 border border-bordergrey/80 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all text-dangerRed"
          >
            <FileText className="h-4 w-4" />
            PDF Statement
          </button>
        </div>
      </div>

      {/* --- FILTER CONTROL PANEL --- */}
      <div className="bg-cardbg border border-bordergrey/85 rounded-2xl p-5 shadow-lg space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-textgrey" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search descriptions, merchant notes..."
              className="w-full bg-darkbg border border-bordergrey/85 focus:border-accent rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-bordergrey focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-accent hover:bg-accent-hover text-white text-sm font-bold rounded-xl shadow-md transition-all flex-shrink-0"
          >
            Search
          </button>
        </form>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-1">
          {/* Type Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-textgrey uppercase tracking-wider mb-1">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full bg-darkbg border border-bordergrey/80 rounded-xl py-2 px-3 text-xs text-white focus:outline-none"
            >
              <option value="">All Types</option>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-textgrey uppercase tracking-wider mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-darkbg border border-bordergrey/80 rounded-xl py-2 px-3 text-xs text-white focus:outline-none"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-[10px] font-semibold text-textgrey uppercase tracking-wider mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-darkbg border border-bordergrey/80 rounded-xl py-1.5 px-3 text-xs text-white focus:outline-none"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-[10px] font-semibold text-textgrey uppercase tracking-wider mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-darkbg border border-bordergrey/80 rounded-xl py-1.5 px-3 text-xs text-white focus:outline-none"
            />
          </div>

          {/* Reset Filters */}
          <div className="col-span-2 md:col-span-1 flex items-end">
            <button
              type="button"
              onClick={handleClearFilters}
              className="w-full py-2 bg-darkbg hover:bg-bordergrey/40 border border-bordergrey/80 rounded-xl text-xs font-bold text-textgrey hover:text-white transition-all flex items-center justify-center gap-1"
            >
              <X className="h-3 w-3" />
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* --- TRANSACTIONS LIST LEDGER --- */}
      <div className="bg-cardbg border border-bordergrey/80 rounded-2xl overflow-hidden shadow-lg">
        {loadingTransactions ? (
          <div className="p-20 text-center flex flex-col items-center justify-center">
            <Loader2 className="h-8 w-8 text-accent animate-spin mb-4" />
            <p className="text-sm text-textgrey">Querying database transactions...</p>
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-20 text-center flex flex-col items-center justify-center text-textgrey">
            <AlertTriangle className="h-12 w-12 text-bordergrey mb-3" />
            <h3 className="font-bold text-white text-md">
              {search || type || category || startDate || endDate
                ? 'No transactions matched filters'
                : 'No transactions recorded yet'}
            </h3>
            <p className="text-xs text-textgrey mt-1">
              {search || type || category || startDate || endDate
                ? 'Try resetting the search inputs or log a new transaction.'
                : 'Use "Add Spend / Income" or CSV Import to start tracking your finances.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-darkbg/50 border-b border-bordergrey/65 text-textgrey text-[10px] font-semibold uppercase tracking-wider">
                  <th className="py-4 px-6">Date</th>
                  <th className="py-4 px-6">Type</th>
                  <th className="py-4 px-6">Category</th>
                  <th className="py-4 px-6">Notes / Description</th>
                  <th className="py-4 px-6 text-right">Amount (INR)</th>
                  <th className="py-4 px-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bordergrey/40 text-xs">
                {transactions.map((txn) => {
                  const isExpense = txn.type === 'expense';
                  return (
                    <tr key={txn.id} className="hover:bg-darkbg/20 transition-all">
                      <td className="py-4 px-6 whitespace-nowrap text-textgrey">{txn.date}</td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-full text-[10px] ${
                          isExpense 
                            ? 'bg-dangerRed/10 text-dangerRed' 
                            : 'bg-successGreen/10 text-successGreen'
                        }`}>
                          {isExpense ? <ArrowDownCircle className="h-3 w-3" /> : <ArrowUpCircle className="h-3 w-3" />}
                          {txn.type.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap font-semibold">{txn.category}</td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2 max-w-xs md:max-w-md">
                          <span className="truncate text-white font-medium">{txn.notes || <span className="text-bordergrey italic">N/A</span>}</span>
                          {txn.is_anomaly && (
                            <span className="flex-shrink-0 bg-dangerRed/15 text-dangerRed border border-dangerRed/20 text-[9px] font-extrabold px-1.5 py-0.5 rounded">
                              Impulse Spend
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap font-extrabold text-sm">
                        <span className={isExpense ? 'text-white' : 'text-successGreen'}>
                          {isExpense ? '-' : '+'}₹{txn.amount.toLocaleString('en-IN')}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center whitespace-nowrap">
                        <button
                          onClick={() => handleDelete(txn.id)}
                          className="p-1.5 text-textgrey hover:text-dangerRed hover:bg-dangerRed/10 rounded-lg transition-all"
                          title="Delete transaction"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* --- CSV IMPORT MODAL --- */}
      {csvModalOpen && (
        <div className="fixed inset-0 bg-darkbg/80 backdrop-blur-sm flex items-center justify-center p-6 z-50 animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-cardbg border border-bordergrey rounded-3xl p-6 shadow-2xl space-y-4 relative">
            <button
              onClick={() => {
                setCsvModalOpen(false);
                setCsvMsg({ type: '', text: '' });
              }}
              className="absolute top-4 right-4 text-textgrey hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div>
              <h3 className="text-lg font-bold text-white">Import CSV Ledger</h3>
              <p className="text-xs text-textgrey mt-0.5">Upload a raw list of student expenses for batch loading.</p>
            </div>

            <div className="p-3 bg-darkbg border border-bordergrey/80 rounded-xl space-y-1.5">
              <span className="text-[10px] font-bold text-accent uppercase tracking-wider flex items-center gap-1">
                <Info className="h-3.5 w-3.5" />
                Required CSV Column Headers
              </span>
              <code className="text-[10px] text-white font-mono block">amount, type, category, date, notes</code>
              <p className="text-[10px] text-textgrey leading-tight">
                Dates must be formatted as YYYY-MM-DD. Type values are 'expense' or 'income'.
              </p>
            </div>

            {csvMsg.text && (
              <div className={`p-3 text-xs font-semibold rounded-xl border ${
                csvMsg.type === 'success' 
                  ? 'bg-successGreen/15 border-successGreen/30 text-successGreen' 
                  : 'bg-dangerRed/15 border-dangerRed/30 text-dangerRed'
              }`}>
                {csvMsg.text}
              </div>
            )}

            <form onSubmit={handleCsvUpload} className="space-y-4">
              <div className="border-2 border-dashed border-bordergrey/80 hover:border-accent/40 rounded-2xl p-6 text-center transition-all cursor-pointer relative">
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => setCsvFile(e.target.files[0])}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Upload className="h-8 w-8 text-textgrey mx-auto mb-2" />
                <span className="text-xs font-bold text-white block">
                  {csvFile ? csvFile.name : 'Select transaction CSV file'}
                </span>
                <span className="text-[10px] text-textgrey mt-1 block">Drag and drop or click to browse</span>
              </div>

              <button
                type="submit"
                disabled={csvLoading || !csvFile}
                className="w-full py-3 bg-gradient-to-r from-accent to-infoBlue disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-md flex items-center justify-center gap-2"
              >
                {csvLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading & Validating...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Process & Import List
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
      
    </div>
  );
};

export default Transactions;
