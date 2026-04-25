import { Transaction } from '../types';
import { format, subDays } from './dateUtils';

export function generateRecurringInstances(
  template: Transaction,
  upToDate: Date = new Date()
): Omit<Transaction, 'id'>[] {
  if (!template.recurringInterval) return [];

  const instances: Omit<Transaction, 'id'>[] = [];
  const startDate = new Date(template.date);
  let current = new Date(startDate);

  while (current <= upToDate) {
    if (current.toISOString() !== template.date) {
      instances.push({
        ...template,
        date: current.toISOString(),
        recurringParentId: template.id,
      });
    }
    switch (template.recurringInterval) {
      case 'daily':
        current.setDate(current.getDate() + 1);
        break;
      case 'weekly':
        current.setDate(current.getDate() + 7);
        break;
      case 'monthly':
        current.setMonth(current.getMonth() + 1);
        break;
    }
    if (instances.length > 365) break;
  }

  return instances;
}
