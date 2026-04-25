export type TransactionType = 'income' | 'expense';

export type RecurringInterval = 'daily' | 'weekly' | 'monthly' | null;

export type TransactionCategory =
  | 'food'
  | 'travel'
  | 'beauty'
  | 'shopping'
  | 'home'
  | 'utilities'
  | 'entertainment'
  | 'transport'
  | 'health'
  | 'education'
  | 'salary'
  | 'investment'
  | 'dining'
  | 'groceries'
  | 'other';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  title: string;
  notes: string;
  date: string; // ISO string
  recurringInterval: RecurringInterval;
  recurringParentId?: string;
}

export interface Budget {
  id: string;
  category: TransactionCategory;
  limit: number;
  period: 'monthly' | 'weekly';
  month: string; // 'YYYY-MM'
}

export interface SavingsGoal {
  id: string;
  label: string;
  current: number;
  target: number;
  color: string;
}

export interface UserProfile {
  name: string;
  email: string;
  isPremium: boolean;
  avatarInitials: string;
  currency: string;
  currencySymbol: string;
  language: string;
  timezone: string;
  biometricsEnabled: boolean;
  pinEnabled: boolean;
  twoFactorEnabled: boolean;
  analyticsEnabled: boolean;
}

export interface AppState {
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  userProfile: UserProfile;
  isAuthenticated: boolean;
  lastVerifiedAt: string | null;

  // Actions
  addTransaction: (tx: Omit<Transaction, 'id'>) => void;
  updateTransaction: (id: string, tx: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;

  addBudget: (budget: Omit<Budget, 'id'>) => void;
  updateBudget: (id: string, budget: Partial<Budget>) => void;
  deleteBudget: (id: string) => void;

  updateUserProfile: (profile: Partial<UserProfile>) => void;
  setAuthenticated: (val: boolean) => void;

  getTotalBalance: () => number;
  getTotalIncome: (month?: string) => number;
  getTotalExpenses: (month?: string) => number;
  getBudgetSpent: (budgetId: string) => number;
  getTransactionsByCategory: (month?: string) => Record<string, number>;
  getSpendingTrend: (days?: number) => { date: string; amount: number }[];
}
