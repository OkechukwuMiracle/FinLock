import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Transaction, Budget, UserProfile, TransactionCategory } from '../types';
import { format, subDays, parseISO, isSameMonth } from '../utils/dateUtils';

const generateId = () => `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const DEFAULT_PROFILE: UserProfile = {
  name: 'Alexander Sterling',
  email: 'alex.sterling@finlock.com',
  isPremium: true,
  avatarInitials: 'AS',
  currency: 'USD',
  currencySymbol: '$',
  language: 'English',
  timezone: 'UTC-5',
  biometricsEnabled: true,
  pinEnabled: true,
  twoFactorEnabled: false,
  analyticsEnabled: true,
};

const SAMPLE_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx_1',
    type: 'expense',
    amount: 1299.00,
    category: 'shopping',
    title: 'Apple Store',
    notes: 'MacBook accessories',
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    recurringInterval: null,
  },
  {
    id: 'tx_2',
    type: 'income',
    amount: 450.25,
    category: 'investment',
    title: 'Dividend Payout',
    notes: 'Quarterly dividend',
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000 - 3600000).toISOString(),
    recurringInterval: null,
  },
  {
    id: 'tx_3',
    type: 'expense',
    amount: 240.50,
    category: 'dining',
    title: 'The Gilded Fork',
    notes: 'Dinner',
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    recurringInterval: null,
  },
  {
    id: 'tx_4',
    type: 'expense',
    amount: 15.99,
    category: 'entertainment',
    title: 'Netflix Subscription',
    notes: 'Monthly plan',
    date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    recurringInterval: 'monthly',
  },
  {
    id: 'tx_5',
    type: 'expense',
    amount: 49.99,
    category: 'health',
    title: 'Gym Membership',
    notes: 'Monthly membership',
    date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    recurringInterval: 'monthly',
  },
  {
    id: 'tx_6',
    type: 'expense',
    amount: 80.75,
    category: 'shopping',
    title: 'Office Supplies',
    notes: 'Stationery and desk organizer',
    date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    recurringInterval: null,
  },
  {
    id: 'tx_7',
    type: 'income',
    amount: 1200.00,
    category: 'salary',
    title: 'Freelance Project',
    notes: 'Web development project',
    date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000 - 7200000).toISOString(),
    recurringInterval: null,
  },
  {
    id: 'tx_8',
    type: 'expense',
    amount: 120.45,
    category: 'utilities',
    title: 'Electricity Bill',
    notes: 'October bill',
    date: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
    recurringInterval: 'monthly',
  },
  {
    id: 'tx_9',
    type: 'expense',
    amount: 9.99,
    category: 'entertainment',
    title: 'Spotify Premium',
    notes: 'Music subscription',
    date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    recurringInterval: 'monthly',
  },
  {
    id: 'tx_10',
    type: 'income',
    amount: 600.00,
    category: 'investment',
    title: 'Market Investment',
    notes: 'Stock returns',
    date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000 - 3600000).toISOString(),
    recurringInterval: null,
  },
  {
    id: 'tx_11',
    type: 'expense',
    amount: 485.00,
    category: 'dining',
    title: 'Dining Out',
    notes: 'Various restaurants',
    date: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
    recurringInterval: null,
  },
  {
    id: 'tx_12',
    type: 'expense',
    amount: 320.00,
    category: 'transport',
    title: 'Transport',
    notes: 'Uber and taxi rides',
    date: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
    recurringInterval: null,
  },
  {
    id: 'tx_13',
    type: 'expense',
    amount: 250.00,
    category: 'groceries',
    title: 'Groceries',
    notes: 'Weekly grocery run',
    date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    recurringInterval: 'weekly',
  },
  {
    id: 'tx_14',
    type: 'income',
    amount: 8240.00,
    category: 'salary',
    title: 'Monthly Salary',
    notes: 'October salary',
    date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    recurringInterval: 'monthly',
  },
  {
    id: 'tx_15',
    type: 'expense',
    amount: 2400.00,
    category: 'home',
    title: 'Housing',
    notes: 'Monthly rent',
    date: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    recurringInterval: 'monthly',
  },
  {
    id: 'tx_16',
    type: 'expense',
    amount: 215.00,
    category: 'transport',
    title: 'Transport Budget',
    notes: 'Transport expenses',
    date: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
    recurringInterval: null,
  },
  {
    id: 'tx_17',
    type: 'expense',
    amount: 650.00,
    category: 'entertainment',
    title: 'Entertainment',
    notes: 'Various entertainment',
    date: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000).toISOString(),
    recurringInterval: null,
  },
  {
    id: 'tx_18',
    type: 'expense',
    amount: 680.00,
    category: 'groceries',
    title: 'Groceries Monthly',
    notes: 'Monthly groceries',
    date: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000).toISOString(),
    recurringInterval: null,
  },
];

const SAMPLE_BUDGETS: Budget[] = [
  { id: 'b_1', category: 'groceries', limit: 1200, period: 'monthly', month: format(new Date(), 'YYYY-MM') },
  { id: 'b_2', category: 'entertainment', limit: 500, period: 'monthly', month: format(new Date(), 'YYYY-MM') },
  { id: 'b_3', category: 'transport', limit: 400, period: 'monthly', month: format(new Date(), 'YYYY-MM') },
  { id: 'b_4', category: 'dining', limit: 600, period: 'monthly', month: format(new Date(), 'YYYY-MM') },
  { id: 'b_5', category: 'home', limit: 2500, period: 'monthly', month: format(new Date(), 'YYYY-MM') },
  { id: 'b_6', category: 'health', limit: 120, period: 'monthly', month: format(new Date(), 'YYYY-MM') },
  { id: 'b_7', category: 'shopping', limit: 300, period: 'monthly', month: format(new Date(), 'YYYY-MM') },
  { id: 'b_8', category: 'utilities', limit: 150, period: 'monthly', month: format(new Date(), 'YYYY-MM') },
];

export const useFinanceStore = create<AppState>()(
  persist(
    (set, get) => ({
      transactions: SAMPLE_TRANSACTIONS,
      budgets: SAMPLE_BUDGETS,
      savingsGoals: [
        { id: 'sg_1', label: 'Investments', current: 65, target: 100, color: '#0047AB' },
        { id: 'sg_2', label: 'Cash Savings', current: 25, target: 100, color: '#4EDEA3' },
        { id: 'sg_3', label: 'Crypto Vault', current: 10, target: 100, color: '#94A3B8' },
      ],
      userProfile: DEFAULT_PROFILE,
      isAuthenticated: false,
      lastVerifiedAt: null,

      addTransaction: (tx) => {
        const newTx: Transaction = { ...tx, id: generateId() };
        set((state) => ({ transactions: [newTx, ...state.transactions] }));
      },

      updateTransaction: (id, tx) => {
        set((state) => ({
          transactions: state.transactions.map((t) => (t.id === id ? { ...t, ...tx } : t)),
        }));
      },

      deleteTransaction: (id) => {
        set((state) => ({
          transactions: state.transactions.filter((t) => t.id !== id),
        }));
      },

      addBudget: (budget) => {
        set((state) => ({ budgets: [...state.budgets, { ...budget, id: generateId() }] }));
      },

      updateBudget: (id, budget) => {
        set((state) => ({
          budgets: state.budgets.map((b) => (b.id === id ? { ...b, ...budget } : b)),
        }));
      },

      deleteBudget: (id) => {
        set((state) => ({ budgets: state.budgets.filter((b) => b.id !== id) }));
      },

      updateUserProfile: (profile) => {
        set((state) => ({ userProfile: { ...state.userProfile, ...profile } }));
      },

      setAuthenticated: (val) => {
        set({ isAuthenticated: val, lastVerifiedAt: val ? new Date().toISOString() : null });
      },

      getTotalBalance: () => {
        const { transactions } = get();
        return transactions.reduce((acc, tx) => {
          return tx.type === 'income' ? acc + tx.amount : acc - tx.amount;
        }, 42950.40);
      },

      getTotalIncome: (month?: string) => {
        const { transactions } = get();
        const targetMonth = month || format(new Date(), 'YYYY-MM');
        return transactions
          .filter((t) => t.type === 'income' && t.date.startsWith(targetMonth))
          .reduce((acc, t) => acc + t.amount, 0);
      },

      getTotalExpenses: (month?: string) => {
        const { transactions } = get();
        const targetMonth = month || format(new Date(), 'YYYY-MM');
        return transactions
          .filter((t) => t.type === 'expense' && t.date.startsWith(targetMonth))
          .reduce((acc, t) => acc + t.amount, 0);
      },

      getBudgetSpent: (budgetId: string) => {
        const { transactions, budgets } = get();
        const budget = budgets.find((b) => b.id === budgetId);
        if (!budget) return 0;
        return transactions
          .filter(
            (t) =>
              t.type === 'expense' &&
              t.category === budget.category &&
              t.date.startsWith(budget.month)
          )
          .reduce((acc, t) => acc + t.amount, 0);
      },

      getTransactionsByCategory: (month?: string) => {
        const { transactions } = get();
        const targetMonth = month || format(new Date(), 'YYYY-MM');
        const result: Record<string, number> = {};
        transactions
          .filter((t) => t.type === 'expense' && t.date.startsWith(targetMonth))
          .forEach((t) => {
            result[t.category] = (result[t.category] || 0) + t.amount;
          });
        return result;
      },

      getSpendingTrend: (days = 14) => {
        const { transactions } = get();
        const result: { date: string; amount: number }[] = [];
        for (let i = days - 1; i >= 0; i--) {
          const d = subDays(new Date(), i);
          const dateStr = format(d, 'YYYY-MM-DD');
          const amount = transactions
            .filter((t) => t.type === 'expense' && t.date.startsWith(dateStr))
            .reduce((acc, t) => acc + t.amount, 0);
          result.push({ date: dateStr, amount });
        }
        return result;
      },
    }),
    {
      name: 'finlock-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        transactions: state.transactions,
        budgets: state.budgets,
        savingsGoals: state.savingsGoals,
        userProfile: state.userProfile,
      }),
    }
  )
);
