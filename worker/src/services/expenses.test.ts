/**
 * Expense Service Tests
 *
 * Verifies the business logic for expense management.
 * Requirements: 17.1, 17.2, 17.3, 17.4, 17.5
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as expenseService from './expenses';
import { Env } from '../types/env';

// Mock the database
const mockDb = {
  select: vi.fn().mockReturnThis(),
  from: vi.fn().mockReturnThis(),
  where: vi.fn(),
  insert: vi.fn().mockReturnThis(),
  values: vi.fn().mockReturnThis(),
  returning: vi.fn(),
  update: vi.fn().mockReturnThis(),
  set: vi.fn().mockReturnThis(),
  delete: vi.fn().mockReturnThis(),
};

vi.mock('../db', () => ({
  getDatabase: vi.fn(() => mockDb),
  schema: {
    shiftExpenses: { id: 'id', shift_id: 'shift_id' },
  },
}));

describe('Expense Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new expense successfully', async () => {
      const input: expenseService.ExpenseInput = {
        shift_id: 'shift-1',
        amount: 50,
        category: 'Supplies',
        notes: 'New supplies',
      };

      mockDb.returning.mockResolvedValueOnce([{ id: 'exp-1', amount: 50 }]);
      const result = await expenseService.create({} as Env, input);

      expect(result.id).toBe('exp-1');
      expect(result.amount).toBe(50);
      expect(mockDb.insert).toHaveBeenCalled();
    });
  });
});
