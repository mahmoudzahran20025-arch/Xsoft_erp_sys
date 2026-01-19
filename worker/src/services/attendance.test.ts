/**
 * Attendance Service Tests
 *
 * Verifies the business logic for attendance management.
 * Requirements: 18.1, 18.2, 18.3, 18.4, 18.5
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as attendanceService from './attendance';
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
  update: vi.fn().mockReturnThis(),
  set: vi.fn().mockReturnThis(),
};

vi.mock('../db', () => ({
  getDatabase: vi.fn(() => mockDb),
  schema: {
    attendance: {
      id: 'id',
      user_id: 'user_id',
      attendance_date: 'attendance_date',
      check_out_time: 'check_out_time',
      check_in_time: 'check_in_time',
    },
  },
}));

describe('Attendance Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('checkIn', () => {
    it('should allow a user to check in successfully', async () => {
      const input: attendanceService.CheckInInput = {
        branch_id: 'branch-1',
        user_id: 'user-1',
      };

      // Ensure no existing entry is found
      mockDb.where.mockReturnValue({ limit: vi.fn().mockResolvedValue([]) });
      mockDb.returning.mockResolvedValueOnce([{ id: 'att-1', status: 'present' }]);

      const result = await attendanceService.checkIn({} as Env, input);

      expect(result.status).toBe('present');
      expect(mockDb.insert).toHaveBeenCalled();
    });

    it('should throw an error if user has already checked in today', async () => {
      const input: attendanceService.CheckInInput = {
        branch_id: 'branch-1',
        user_id: 'user-1',
      };

      // Mock finding an existing entry
      mockDb.where.mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'existing-att' }]) });

      await expect(attendanceService.checkIn({} as Env, input)).rejects.toThrow('User has already checked in today.');
    });
  });

  describe('checkOut', () => {
    it('should allow a user to check out successfully', async () => {
      const input: attendanceService.CheckOutInput = {
        attendance_id: 'att-1',
      };
      const checkInTime = new Date();
      mockDb.where.mockResolvedValueOnce([{ id: 'att-1', check_in_time: checkInTime, check_out_time: null }]);
      mockDb.returning.mockResolvedValueOnce([{ id: 'att-1', status: 'present', work_hours: 1 }]);

      mockDb.update.mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            returning: mockDb.returning,
          }),
        }),
      });

      const result = await attendanceService.checkOut({} as Env, input);
      expect(result.work_hours).toBeGreaterThan(0);
      expect(mockDb.update).toHaveBeenCalled();
    });
  });
});
