/**
 * Shift Service Tests
 * 
 * Verifies the business logic for shift management.
 * Requirements: 16.1, 16.2, 16.3, 16.4, 16.5
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as shiftService from './shifts';
import { Env } from '../types/env';

// Mock the database
const mockDb = {
  select: vi.fn().mockReturnThis(),
  from: vi.fn().mockReturnThis(),
  where: vi.fn(),
  limit: vi.fn(),
  insert: vi.fn().mockReturnThis(),
  values: vi.fn().mockReturnThis(),
  returning: vi.fn(),
};

vi.mock('../db', () => ({
  getDatabase: vi.fn(() => mockDb),
  schema: {
    shifts: 'shifts',
  },
}));

describe('Shift Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('openShift', () => {
    it('should open a new shift successfully', async () => {
      const input: shiftService.OpenShiftInput = {
        branch_id: 'branch-1',
        user_id: 'user-1',
        opening_balance: 100,
      };

      // Ensure no existing open shift is found
      mockDb.where.mockReturnValue({ limit: vi.fn().mockResolvedValue([]) });
      mockDb.returning.mockResolvedValueOnce([{ id: 'shift-1', status: 'open' }]);

      const result = await shiftService.openShift({} as Env, input);

      expect(result.status).toBe('open');
      expect(mockDb.insert).toHaveBeenCalled();
    });

    it('should throw an error if a shift is already open', async () => {
      const input: shiftService.OpenShiftInput = {
        branch_id: 'branch-1',
        user_id: 'user-1',
        opening_balance: 100,
      };

      // Mock finding an existing open shift
      mockDb.where.mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'existing-shift', status: 'open' }]) });

      await expect(shiftService.openShift({} as Env, input)).rejects.toThrow('An open shift already exists for this branch.');
    });
  });
});
