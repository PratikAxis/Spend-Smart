import React, { useState, useEffect } from 'react';
import { PlusCircle, Loader2 } from 'lucide-react';

const EXPENSE_CATEGORIES = ['Food', 'Rent/Hostel', 'Entertainment', 'Travel', 'Shopping', 'Academics', 'Miscellaneous'];
const INCOME_CATEGORIES = ['Allowance', 'Stipend', 'Miscellaneous'];

const TransactionForm = ({ onSubmit, onClose, initialData = null }) => {
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense');
  const [category, setCategory] = useState('Food');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (type === 'expense') {
      setCategory('Food');
    } else {
      setCategory('Allowance');
    }
  }, [type]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }

    setLoading(true);
    const result = await onSubmit({
      amount: parsedAmount,
      type,
      category,
      date,
      notes: notes.trim() || null
    });
    setLoading(false);

    if (result.success) {
      // Clear form
      setAmount('');
      setNotes('');
      if (onClose) onClose();
    } else {
      setError(result.error || 'Failed to save transaction.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-white">
      {error && (
        <div className="p-3 bg-dangerRed/15 border border-dangerRed/30 text-dangerRed rounded-xl text-sm font-semibold">
          {error}
        </div>
      )}

      {/* Type Toggle */}
      <div>
        <label className="block text-xs font-semibold text-textgrey uppercase tracking-wider mb-2">Type</label>
        <div className="grid grid-cols-2 gap-2 bg-darkbg p-1 rounded-xl border border-bordergrey/80">
          <button
            type="button"
            onClick={() => setType('expense')}
            className={`py-2 text-sm font-bold rounded-lg transition-all ${
              type === 'expense'
                ? 'bg-dangerRed text-white shadow-md'
                : 'text-textgrey hover:text-white'
            }`}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => setType('income')}
            className={`py-2 text-sm font-bold rounded-lg transition-all ${
              type === 'income'
                ? 'bg-successGreen text-darkbg shadow-md'
                : 'text-textgrey hover:text-white'
            }`}
          >
            Income
          </button>
        </div>
      </div>

      {/* Amount Input */}
      <div>
        <label className="block text-xs font-semibold text-textgrey uppercase tracking-wider mb-2">Amount (INR)</label>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-textgrey">₹</span>
          <input
            type="number"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full bg-darkbg border border-bordergrey/80 focus:border-accent rounded-xl py-3 pl-8 pr-4 text-white font-bold placeholder-bordergrey focus:outline-none focus:ring-1 focus:ring-accent"
            required
          />
        </div>
      </div>

      {/* Category Select */}
      <div>
        <label className="block text-xs font-semibold text-textgrey uppercase tracking-wider mb-2">Category</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full bg-darkbg border border-bordergrey/80 focus:border-accent rounded-xl py-3 px-4 text-white focus:outline-none focus:ring-1 focus:ring-accent"
        >
          {type === 'expense'
            ? EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))
            : INCOME_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
        </select>
      </div>

      {/* Date Input */}
      <div>
        <label className="block text-xs font-semibold text-textgrey uppercase tracking-wider mb-2">Date</label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full bg-darkbg border border-bordergrey/80 focus:border-accent rounded-xl py-3 px-4 text-white focus:outline-none focus:ring-1 focus:ring-accent"
          required
        />
      </div>

      {/* Notes Input */}
      <div>
        <label className="block text-xs font-semibold text-textgrey uppercase tracking-wider mb-2">Notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Canteen chai and samosa"
          rows="3"
          className="w-full bg-darkbg border border-bordergrey/80 focus:border-accent rounded-xl py-3 px-4 text-white placeholder-bordergrey focus:outline-none focus:ring-1 focus:ring-accent resize-none"
        />
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading}
        className={`w-full py-3 mt-2 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
          type === 'expense'
            ? 'bg-gradient-to-r from-accent to-dangerRed text-white hover:opacity-95 shadow-lg shadow-accent/20'
            : 'bg-gradient-to-r from-successGreen to-infoBlue text-darkbg hover:opacity-95 shadow-lg shadow-successGreen/20'
        }`}
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Saving Transaction...
          </>
        ) : (
          <>
            <PlusCircle className="h-4 w-4" />
            Add Transaction
          </>
        )}
      </button>
    </form>
  );
};

export default TransactionForm;
