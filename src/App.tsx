/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Wallet, 
  PlusCircle, 
  MinusCircle, 
  Calendar, 
  BarChart3, 
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Receipt,
  ChevronRight,
  X
} from 'lucide-react';
import { 
  format, 
  addDays, 
  isBefore, 
  startOfMonth, 
  endOfMonth, 
  isWithinInterval,
  getDate,
  set
} from 'date-fns';
import { 
  IncomeEntry, 
  ExpenseEntry, 
  Bill, 
  CATEGORIES, 
  SEED_INCOME, 
  SEED_EXPENSES, 
  SEED_BILLS 
} from './types';

// --- Components ---

const Card = ({ children, className = "", ...props }: { children: React.ReactNode, className?: string, [key: string]: any }) => (
  <div {...props} className={`bg-navy-800 rounded-2xl p-5 shadow-lg border border-navy-700 ${className}`}>
    {children}
  </div>
);

const Button = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  className = "",
  disabled = false
}: { 
  children: React.ReactNode, 
  onClick?: () => void, 
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost',
  className?: string,
  disabled?: boolean
}) => {
  const variants = {
    primary: 'bg-accent-green text-navy-900 font-bold hover:bg-opacity-90',
    secondary: 'bg-navy-700 text-white hover:bg-navy-600',
    danger: 'bg-accent-red text-white hover:bg-opacity-90',
    ghost: 'bg-transparent text-white hover:bg-navy-700'
  };

  return (
    <button 
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-3 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

const Input = ({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div className="flex flex-col gap-1.5 w-full">
    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{label}</label>
    <input 
      {...props}
      className="bg-navy-700 border border-navy-600 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-accent-green transition-colors w-full"
    />
  </div>
);

const Select = ({ label, options, value, onChange }: { label: string, options: string[], value: string, onChange: (val: string) => void }) => (
  <div className="flex flex-col gap-1.5 w-full">
    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{label}</label>
    <select 
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-navy-700 border border-navy-600 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-accent-green transition-colors w-full appearance-none"
    >
      {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
    </select>
  </div>
);

// --- Main App ---

export default function App() {
  const [incomes, setIncomes] = useState<IncomeEntry[]>(() => {
    const saved = localStorage.getItem('flow_incomes');
    return saved ? JSON.parse(saved) : SEED_INCOME;
  });

  const [expenses, setExpenses] = useState<ExpenseEntry[]>(() => {
    const saved = localStorage.getItem('flow_expenses');
    return saved ? JSON.parse(saved) : SEED_EXPENSES;
  });

  const [bills, setBills] = useState<Bill[]>(() => {
    const saved = localStorage.getItem('flow_bills');
    return saved ? JSON.parse(saved) : SEED_BILLS;
  });

  const [activeTab, setActiveTab] = useState<'dash' | 'income' | 'expense' | 'bills' | 'summary'>('dash');
  const [showModal, setShowModal] = useState<'income' | 'expense' | 'bill' | null>(null);

  // Persistence
  useEffect(() => {
    localStorage.setItem('flow_incomes', JSON.stringify(incomes));
    localStorage.setItem('flow_expenses', JSON.stringify(expenses));
    localStorage.setItem('flow_bills', JSON.stringify(bills));
  }, [incomes, expenses, bills]);

  // Calculations
  const totalIncome = useMemo(() => incomes.reduce((sum, i) => sum + i.amount, 0), [incomes]);
  const totalExpenses = useMemo(() => expenses.reduce((sum, e) => sum + e.amount, 0), [expenses]);
  const currentBalance = totalIncome - totalExpenses;
  
  const taxReserve = useMemo(() => incomes.reduce((sum, i) => sum + (i.amount * i.taxRate), 0), [incomes]);
  
  const upcomingBills = useMemo(() => {
    const today = new Date();
    const currentDay = getDate(today);
    
    return bills.map(bill => {
      let dueDate = set(today, { date: bill.dueDate, hours: 0, minutes: 0, seconds: 0 });
      if (bill.dueDate < currentDay) {
        // Bill already passed this month, look at next month
        dueDate = set(today, { month: today.getMonth() + 1, date: bill.dueDate });
      }
      return { ...bill, actualDueDate: dueDate };
    }).filter(bill => isBefore(bill.actualDueDate, addDays(today, 30)));
  }, [bills]);

  const upcomingBillsTotal = upcomingBills.reduce((sum, b) => sum + b.amount, 0);
  
  const safeToSpend = currentBalance - taxReserve - upcomingBillsTotal;

  // Bill Warnings
  const billWarnings = useMemo(() => {
    const today = new Date();
    const warningThreshold = addDays(today, 5);
    return upcomingBills.filter(bill => 
      isBefore(bill.actualDueDate, warningThreshold) && currentBalance < bill.amount
    );
  }, [upcomingBills, currentBalance]);

  // Handlers
  const addIncome = (amount: number, source: string, date: string) => {
    const newEntry: IncomeEntry = {
      id: Math.random().toString(36).substr(2, 9),
      amount,
      source,
      date,
      taxRate: 0.3 // Default 30%
    };
    setIncomes([newEntry, ...incomes]);
    setShowModal(null);
  };

  const addExpense = (amount: number, category: string, description: string, date: string) => {
    const newEntry: ExpenseEntry = {
      id: Math.random().toString(36).substr(2, 9),
      amount,
      category,
      description,
      date
    };
    setExpenses([newEntry, ...expenses]);
    setShowModal(null);
  };

  const addBill = (name: string, amount: number, dueDate: number, category: string) => {
    const newBill: Bill = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      amount,
      dueDate,
      category
    };
    setBills([...bills, newBill]);
    setShowModal(null);
  };

  return (
    <div className="min-h-screen pb-24 max-w-md mx-auto relative px-4 pt-8">
      {/* Header */}
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">FlowBudget</h1>
          <p className="text-gray-400 text-sm">{format(new Date(), 'EEEE, MMMM do')}</p>
        </div>
        <div className="bg-navy-800 p-2 rounded-full border border-navy-700">
          <Wallet className="text-accent-green" size={24} />
        </div>
      </header>

      {/* Main Content */}
      <main>
        <AnimatePresence mode="wait">
          {activeTab === 'dash' && (
            <motion.div 
              key="dash"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Safe to Spend */}
              <Card className="text-center py-10 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-accent-green to-transparent opacity-50" />
                <h2 className="text-gray-400 text-sm font-semibold uppercase tracking-widest mb-2">Safe to Spend</h2>
                <div className={`text-6xl font-black mb-4 ${safeToSpend >= 0 ? 'text-accent-green' : 'text-accent-red'}`}>
                  ${safeToSpend.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <p className="text-gray-400 text-xs px-8">
                  After accounting for <span className="text-white font-medium">${taxReserve.toFixed(0)}</span> in taxes and <span className="text-white font-medium">${upcomingBillsTotal.toFixed(0)}</span> in upcoming bills.
                </p>
              </Card>

              {/* Quick Stats */}
              <div className="grid grid-cols-2 gap-4">
                <Card className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 text-gray-400 text-xs font-semibold uppercase">
                    <TrendingUp size={14} className="text-accent-green" />
                    Balance
                  </div>
                  <div className="text-xl font-bold">${currentBalance.toLocaleString()}</div>
                </Card>
                <Card className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 text-gray-400 text-xs font-semibold uppercase">
                    <AlertCircle size={14} className="text-accent-red" />
                    Tax Reserve
                  </div>
                  <div className="text-xl font-bold text-accent-red">-${taxReserve.toLocaleString()}</div>
                </Card>
              </div>

              {/* Bill Warnings */}
              {billWarnings.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400">Critical Warnings</h3>
                  {billWarnings.map(bill => (
                    <div key={bill.id} className="bg-accent-red bg-opacity-10 border border-accent-red border-opacity-30 rounded-xl p-4 flex items-center gap-4">
                      <div className="bg-accent-red p-2 rounded-lg">
                        <AlertCircle size={20} className="text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="font-bold text-sm">Low Balance for {bill.name}</div>
                        <div className="text-xs text-gray-300">Due in {format(bill.actualDueDate, 'd')} days • ${bill.amount}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Recent Activity */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400">Recent Activity</h3>
                  <button onClick={() => setActiveTab('summary')} className="text-accent-green text-xs font-bold">View All</button>
                </div>
                <div className="space-y-2">
                  {[...incomes, ...expenses]
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .slice(0, 4)
                    .map((item) => (
                      <div key={item.id} className="bg-navy-800 p-4 rounded-xl flex items-center justify-between border border-navy-700">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${'source' in item ? 'bg-accent-green bg-opacity-10 text-accent-green' : 'bg-accent-red bg-opacity-10 text-accent-red'}`}>
                            {'source' in item ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                          </div>
                          <div>
                            <div className="font-bold text-sm">{'source' in item ? item.source : item.description}</div>
                            <div className="text-xs text-gray-400">{format(new Date(item.date), 'MMM d')}</div>
                          </div>
                        </div>
                        <div className={`font-bold ${'source' in item ? 'text-accent-green' : 'text-white'}`}>
                          {'source' in item ? '+' : '-'}${item.amount}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'income' && (
            <motion.div 
              key="income"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">Income Log</h2>
                <Button onClick={() => setShowModal('income')} className="py-2 px-4 text-sm">
                  <PlusCircle size={18} /> Add Income
                </Button>
              </div>
              <div className="space-y-3">
                {incomes.map(income => (
                  <Card key={income.id} className="flex justify-between items-center">
                    <div>
                      <div className="font-bold">{income.source}</div>
                      <div className="text-xs text-gray-400">{format(new Date(income.date), 'MMMM d, yyyy')}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-accent-green font-bold text-lg">+${income.amount}</div>
                      <div className="text-[10px] text-gray-500 uppercase tracking-tighter">Tax: -${(income.amount * income.taxRate).toFixed(0)}</div>
                    </div>
                  </Card>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'expense' && (
            <motion.div 
              key="expense"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">Expenses</h2>
                <Button onClick={() => setShowModal('expense')} variant="secondary" className="py-2 px-4 text-sm">
                  <MinusCircle size={18} /> Log Expense
                </Button>
              </div>
              <div className="space-y-3">
                {expenses.map(expense => (
                  <Card key={expense.id} className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="bg-navy-700 p-2 rounded-lg text-gray-400">
                        <Receipt size={18} />
                      </div>
                      <div>
                        <div className="font-bold">{expense.description}</div>
                        <div className="text-xs text-gray-400">{expense.category} • {format(new Date(expense.date), 'MMM d')}</div>
                      </div>
                    </div>
                    <div className="font-bold text-lg">-${expense.amount}</div>
                  </Card>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'bills' && (
            <motion.div 
              key="bills"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">Recurring Bills</h2>
                <Button onClick={() => setShowModal('bill')} variant="secondary" className="py-2 px-4 text-sm">
                  <Calendar size={18} /> Add Bill
                </Button>
              </div>
              <div className="space-y-3">
                {bills.map(bill => (
                  <Card key={bill.id} className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="bg-navy-700 p-2 rounded-lg text-accent-green">
                        <Calendar size={18} />
                      </div>
                      <div>
                        <div className="font-bold">{bill.name}</div>
                        <div className="text-xs text-gray-400">Due day: {bill.dueDate} of month</div>
                      </div>
                    </div>
                    <div className="font-bold text-lg">${bill.amount}</div>
                  </Card>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'summary' && (
            <motion.div 
              key="summary"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <h2 className="text-xl font-bold">Monthly Summary</h2>
              <Card className="space-y-4">
                <div className="flex justify-between items-center pb-4 border-bottom border-navy-700">
                  <div className="text-gray-400">Total Earned</div>
                  <div className="text-accent-green font-bold text-xl">${totalIncome.toLocaleString()}</div>
                </div>
                <div className="flex justify-between items-center pb-4 border-bottom border-navy-700">
                  <div className="text-gray-400">Total Spent</div>
                  <div className="font-bold text-xl">-${totalExpenses.toLocaleString()}</div>
                </div>
                <div className="flex justify-between items-center pb-4 border-bottom border-navy-700">
                  <div className="text-gray-400">Tax Set Aside</div>
                  <div className="text-accent-red font-bold text-xl">-${taxReserve.toLocaleString()}</div>
                </div>
                <div className="flex justify-between items-center pt-2">
                  <div className="text-white font-bold">Net Savings</div>
                  <div className="text-accent-green font-black text-2xl">${(totalIncome - totalExpenses - taxReserve).toLocaleString()}</div>
                </div>
              </Card>

              <div className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400">Spending by Category</h3>
                {CATEGORIES.map(cat => {
                  const catTotal = expenses.filter(e => e.category === cat).reduce((sum, e) => sum + e.amount, 0);
                  if (catTotal === 0) return null;
                  const percentage = (catTotal / totalExpenses) * 100;
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span>{cat}</span>
                        <span>${catTotal} ({percentage.toFixed(0)}%)</span>
                      </div>
                      <div className="h-2 bg-navy-700 rounded-full overflow-hidden">
                        <div className="h-full bg-accent-green" style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 bg-navy-800 border-t border-navy-700 px-6 py-4 flex justify-between items-center z-40 max-w-md mx-auto">
        <NavButton active={activeTab === 'dash'} onClick={() => setActiveTab('dash')} icon={<Wallet size={20} />} label="Dash" />
        <NavButton active={activeTab === 'income'} onClick={() => setActiveTab('income')} icon={<TrendingUp size={20} />} label="Income" />
        <div className="relative -top-8">
          <button 
            onClick={() => setShowModal('expense')}
            className="bg-accent-green text-navy-900 p-4 rounded-full shadow-xl shadow-accent-green/20 active:scale-90 transition-transform"
          >
            <PlusCircle size={28} />
          </button>
        </div>
        <NavButton active={activeTab === 'bills'} onClick={() => setActiveTab('bills')} icon={<Calendar size={20} />} label="Bills" />
        <NavButton active={activeTab === 'summary'} onClick={() => setActiveTab('summary')} icon={<BarChart3 size={20} />} label="Stats" />
      </nav>

      {/* Modals */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowModal(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="bg-navy-800 w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 relative z-10 border border-navy-700"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">
                  {showModal === 'income' && 'Log Income'}
                  {showModal === 'expense' && 'Log Expense'}
                  {showModal === 'bill' && 'Add Recurring Bill'}
                </h3>
                <button onClick={() => setShowModal(null)} className="p-2 hover:bg-navy-700 rounded-full">
                  <X size={20} />
                </button>
              </div>

              {showModal === 'income' && <IncomeForm onSubmit={addIncome} />}
              {showModal === 'expense' && <ExpenseForm onSubmit={addExpense} />}
              {showModal === 'bill' && <BillForm onSubmit={addBill} />}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center gap-1 transition-colors ${active ? 'text-accent-green' : 'text-gray-500'}`}
    >
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
    </button>
  );
}

// --- Forms ---

function IncomeForm({ onSubmit }: { onSubmit: (amount: number, source: string, date: string) => void }) {
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  return (
    <div className="space-y-4">
      <Input label="Amount ($)" type="number" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} />
      <Input label="Source" placeholder="e.g. Uber, Upwork" value={source} onChange={e => setSource(e.target.value)} />
      <Input label="Date" type="date" value={date} onChange={e => setDate(e.target.value)} />
      <div className="bg-navy-700 p-4 rounded-xl border border-navy-600">
        <div className="flex justify-between text-xs mb-1">
          <span className="text-gray-400">Estimated Tax (30%)</span>
          <span className="text-accent-red font-bold">-${(Number(amount) * 0.3).toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm font-bold">
          <span>Net Income</span>
          <span className="text-accent-green">${(Number(amount) * 0.7).toFixed(2)}</span>
        </div>
      </div>
      <Button 
        className="w-full" 
        onClick={() => onSubmit(Number(amount), source, date)}
        disabled={!amount || !source}
      >
        Save Income
      </Button>
    </div>
  );
}

function ExpenseForm({ onSubmit }: { onSubmit: (amount: number, category: string, description: string, date: string) => void }) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  return (
    <div className="space-y-4">
      <Input label="Amount ($)" type="number" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} />
      <Select label="Category" options={CATEGORIES} value={category} onChange={setCategory} />
      <Input label="Description" placeholder="e.g. Lunch, New Laptop" value={description} onChange={e => setDescription(e.target.value)} />
      <Input label="Date" type="date" value={date} onChange={e => setDate(e.target.value)} />
      <Button 
        className="w-full" 
        onClick={() => onSubmit(Number(amount), category, description, date)}
        disabled={!amount || !description}
      >
        Log Expense
      </Button>
    </div>
  );
}

function BillForm({ onSubmit }: { onSubmit: (name: string, amount: number, dueDate: number, category: string) => void }) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('1');
  const [category, setCategory] = useState('Utilities');

  return (
    <div className="space-y-4">
      <Input label="Bill Name" placeholder="e.g. Rent, Netflix" value={name} onChange={e => setName(e.target.value)} />
      <Input label="Amount ($)" type="number" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} />
      <Input label="Due Day (1-31)" type="number" min="1" max="31" value={dueDate} onChange={e => setDueDate(e.target.value)} />
      <Select label="Category" options={CATEGORIES} value={category} onChange={setCategory} />
      <Button 
        className="w-full" 
        onClick={() => onSubmit(name, Number(amount), Number(dueDate), category)}
        disabled={!name || !amount}
      >
        Add Bill
      </Button>
    </div>
  );
}
