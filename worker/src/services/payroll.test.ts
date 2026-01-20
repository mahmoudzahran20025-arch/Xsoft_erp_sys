/**
 * Payroll Service Tests
 * 
 * Verifies the business logic for payroll calculation.
 * Requirements: 19.1, 19.2, 19.3, 19.4, 19.5
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as payrollService from './payroll';
import { Env } from '../types/env';

// Mock attendance records
const mockAttendance = [
  { work_hours: 8 },
  { work_hours: 7.5 },
  { work_hours: 8.25 },
];

// Mock the database
const mockDb = {
  select: vi.fn().mockReturnThis(),
  from: vi.fn().mockReturnThis(),
  where: vi.fn(),
};

vi.mock('../db', () => ({
  getDatabase: vi.fn(() => mockDb),
  schema: {
    attendance: 'attendance',
    users: 'users',
  },
}));

describe('Payroll Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('calculatePayroll', () => {
    it('should calculate payroll correctly based on attendance', async () => {
      const input: payrollService.PayrollCalculationInput = {
        user_id: 'user-1',
        start_date: new Date('2023-01-01'),
        end_date: new Date('2023-01-31'),
      };

      mockDb.where
        .mockResolvedValueOnce([{ hourly_rate: 20 }])
        .mockResolvedValueOnce(mockAttendance);
      const result = await payrollService.calculatePayroll({} as Env, input);

      const expectedHours = 8 + 7.5 + 8.25;
      const expectedSalary = expectedHours * 20;

      expect(result.total_hours).toBe(expectedHours);
      expect(result.base_salary).toBe(expectedSalary);
    });
  });
});
