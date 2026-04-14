/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface IncomeEntry {
  id: string;
  amount: number;
  source: string;
  date: string;
  taxRate: number;
}

export interface ExpenseEntry {
  id: string;
  amount: number;
  category: string;
  description: string;
  date: string;
}

export interface Bill {
  id: string;
  name: string;
  amount: number;
  dueDate: number; // Day of month (1-31)
  category: string;
}

export type Category = 'Food' | 'Transport' | 'Tools' | 'Rent' | 'Utilities' | 'Entertainment' | 'Other';

export const CATEGORIES: Category[] = ['Food', 'Transport', 'Tools', 'Rent', 'Utilities', 'Entertainment', 'Other'];

export const SEED_INCOME: IncomeEntry[] = [
  { id: '1', amount: 1200, source: 'Freelance Project', date: new Date().toISOString(), taxRate: 0.3 },
  { id: '2', amount: 450, source: 'Uber', date: new Date(Date.now() - 86400000 * 2).toISOString(), taxRate: 0.25 },
];

export const SEED_EXPENSES: ExpenseEntry[] = [
  { id: 'e1', amount: 45, category: 'Food', description: 'Grocery run', date: new Date().toISOString() },
  { id: 'e2', amount: 20, category: 'Transport', description: 'Gas', date: new Date(Date.now() - 86400000).toISOString() },
];

export const SEED_BILLS: Bill[] = [
  { id: 'b1', name: 'Rent', amount: 800, dueDate: 1, category: 'Rent' },
  { id: 'b2', name: 'Internet', amount: 60, dueDate: 15, category: 'Utilities' },
];
