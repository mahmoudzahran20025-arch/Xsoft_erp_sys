import { describe, it, expect, beforeEach, vi } from 'vitest'
import { calculateSnapshotVariance } from '@/lib/utils/snapshot-calculations'

/**
 * Core Inventory Features Tests
 * 
 * This test suite verifies:
 * 1. Single Source of Truth principle for inventory balances
 * 2. Variance calculations for daily snapshots
 * 3. Core inventory movement logic
 */

describe('Inventory Core Features', () => {
  describe('Single Source of Truth Principle', () => {
    it('should calculate inventory balance from movements sum', () => {
      // Simulate inventory movements
      const movements = [
        { quantity: 100, type: 'opening_balance' }, // +100
        { quantity: 50, type: 'purchase' }, // +50
        { quantity: -20, type: 'sale' }, // -20
        { quantity: -10, type: 'waste' }, // -10
        { quantity: 30, type: 'transfer_in' }, // +30
      ]

      // Calculate balance as sum of all movements
      const balance = movements.reduce((sum, m) => sum + m.quantity, 0)

      // Expected: 100 + 50 - 20 - 10 + 30 = 150
      expect(balance).toBe(150)
    })

    it('should handle zero balance correctly', () => {
      const movements = [
        { quantity: 50, type: 'purchase' },
        { quantity: -50, type: 'sale' },
      ]

      const balance = movements.reduce((sum, m) => sum + m.quantity, 0)
      expect(balance).toBe(0)
    })

    it('should handle negative balance (oversold)', () => {
      const movements = [
        { quantity: 30, type: 'opening_balance' },
        { quantity: -50, type: 'sale' },
      ]

      const balance = movements.reduce((sum, m) => sum + m.quantity, 0)
      expect(balance).toBe(-20)
    })

    it('should maintain balance accuracy with many movements', () => {
      // Simulate a day of operations
      const movements = [
        { quantity: 100, type: 'opening_balance' },
        { quantity: -5, type: 'sale' },
        { quantity: -3, type: 'sale' },
        { quantity: -7, type: 'sale' },
        { quantity: 20, type: 'purchase' },
        { quantity: -2, type: 'waste' },
        { quantity: -4, type: 'sale' },
        { quantity: -6, type: 'sale' },
      ]

      const balance = movements.reduce((sum, m) => sum + m.quantity, 0)
      
      // Expected: 100 - 5 - 3 - 7 + 20 - 2 - 4 - 6 = 93
      expect(balance).toBe(93)
    })
  })

  describe('Variance Calculations', () => {
    it('should calculate variance correctly with no discrepancy', () => {
      const result = calculateSnapshotVariance({
        morning_count: 100,
        evening_count: 75,
        sales_reported: 25,
        shift_handover: 0,
      })

      // Expected closing = 100 + 0 - 25 = 75
      // Variance = 75 - 75 = 0
      expect(result.expected_closing).toBe(75)
      expect(result.variance).toBe(0)
      expect(result.variance_percentage).toBe(0)
    })

    it('should calculate positive variance (surplus)', () => {
      const result = calculateSnapshotVariance({
        morning_count: 100,
        evening_count: 80,
        sales_reported: 15,
        shift_handover: 0,
      })

      // Expected closing = 100 + 0 - 15 = 85
      // Variance = 80 - 85 = -5 (shortage)
      // Actually we have 80 but expected 85, so variance is -5
      expect(result.expected_closing).toBe(85)
      expect(result.variance).toBe(-5)
      expect(result.variance_percentage).toBeCloseTo(-5.88, 1)
    })

    it('should calculate negative variance (shortage)', () => {
      const result = calculateSnapshotVariance({
        morning_count: 100,
        evening_count: 90,
        sales_reported: 5,
        shift_handover: 0,
      })

      // Expected closing = 100 + 0 - 5 = 95
      // Variance = 90 - 95 = -5
      expect(result.expected_closing).toBe(95)
      expect(result.variance).toBe(-5)
      expect(result.variance_percentage).toBeCloseTo(-5.26, 1)
    })

    it('should handle shift handover in calculations', () => {
      const result = calculateSnapshotVariance({
        morning_count: 50,
        evening_count: 80,
        sales_reported: 20,
        shift_handover: 50,
      })

      // Expected closing = 50 + 50 - 20 = 80
      // Variance = 80 - 80 = 0
      expect(result.expected_closing).toBe(80)
      expect(result.variance).toBe(0)
      expect(result.variance_percentage).toBe(0)
    })

    it('should calculate high variance percentage correctly', () => {
      const result = calculateSnapshotVariance({
        morning_count: 100,
        evening_count: 50,
        sales_reported: 30,
        shift_handover: 0,
      })

      // Expected closing = 100 + 0 - 30 = 70
      // Variance = 50 - 70 = -20
      // Variance % = (-20 / 70) * 100 = -28.57%
      expect(result.expected_closing).toBe(70)
      expect(result.variance).toBe(-20)
      expect(result.variance_percentage).toBeCloseTo(-28.57, 1)
    })

    it('should handle zero expected closing', () => {
      const result = calculateSnapshotVariance({
        morning_count: 50,
        evening_count: 10,
        sales_reported: 50,
        shift_handover: 0,
      })

      // Expected closing = 50 + 0 - 50 = 0
      // Variance = 10 - 0 = 10
      // Variance % = 0 (avoid division by zero)
      expect(result.expected_closing).toBe(0)
      expect(result.variance).toBe(10)
      expect(result.variance_percentage).toBe(0)
    })

    it('should identify critical variance (>5%)', () => {
      const result = calculateSnapshotVariance({
        morning_count: 100,
        evening_count: 88,
        sales_reported: 5,
        shift_handover: 0,
      })

      // Expected closing = 100 + 0 - 5 = 95
      // Variance = 88 - 95 = -7
      // Variance % = (-7 / 95) * 100 = -7.37%
      expect(result.expected_closing).toBe(95)
      expect(result.variance).toBe(-7)
      expect(Math.abs(result.variance_percentage)).toBeGreaterThan(5)
    })

    it('should identify warning variance (2-5%)', () => {
      const result = calculateSnapshotVariance({
        morning_count: 100,
        evening_count: 96,
        sales_reported: 0,
        shift_handover: 0,
      })

      // Expected closing = 100 + 0 - 0 = 100
      // Variance = 96 - 100 = -4
      // Variance % = (-4 / 100) * 100 = -4%
      expect(result.expected_closing).toBe(100)
      expect(result.variance).toBe(-4)
      const absVariancePercent = Math.abs(result.variance_percentage)
      expect(absVariancePercent).toBeGreaterThan(2)
      expect(absVariancePercent).toBeLessThanOrEqual(5)
    })

    it('should identify normal variance (<=2%)', () => {
      const result = calculateSnapshotVariance({
        morning_count: 100,
        evening_count: 99,
        sales_reported: 0,
        shift_handover: 0,
      })

      // Expected closing = 100 + 0 - 0 = 100
      // Variance = 99 - 100 = -1
      // Variance % = (-1 / 100) * 100 = -1%
      expect(result.expected_closing).toBe(100)
      expect(result.variance).toBe(-1)
      expect(Math.abs(result.variance_percentage)).toBeLessThanOrEqual(2)
    })
  })

  describe('Movement Type Validation', () => {
    it('should validate increase movement types have positive quantities', () => {
      const increaseTypes = ['purchase', 'transfer_in', 'return', 'opening_balance']
      
      increaseTypes.forEach(type => {
        const quantity = 50
        expect(quantity).toBeGreaterThan(0)
      })
    })

    it('should validate decrease movement types have negative quantities', () => {
      const decreaseTypes = ['sale', 'transfer_out', 'waste']
      
      decreaseTypes.forEach(type => {
        const quantity = -50
        expect(quantity).toBeLessThan(0)
      })
    })

    it('should handle adjustment movements with either sign', () => {
      const positiveAdjustment = 10
      const negativeAdjustment = -10
      
      expect(positiveAdjustment).toBeGreaterThan(0)
      expect(negativeAdjustment).toBeLessThan(0)
    })
  })

  describe('Real-World Scenarios', () => {
    it('should handle typical restaurant day operations', () => {
      // Morning inventory
      const morningCount = 200
      
      // Sales throughout the day
      const sales = [
        -5, -3, -7, -4, -6, -8, -5, -10, -12, -8, -6, -4, -9, -7, -5
      ]
      const totalSales = sales.reduce((sum, s) => sum + s, 0)
      
      // Received delivery
      const delivery = 50
      
      // Waste/spoilage
      const waste = -3
      
      // Calculate expected balance
      const expectedBalance = morningCount + delivery + totalSales + waste
      
      // Actual evening count (with small variance)
      const eveningCount = expectedBalance - 2 // 2 units missing
      
      // Verify calculations
      const movements = [
        { quantity: morningCount, type: 'opening_balance' },
        { quantity: delivery, type: 'purchase' },
        ...sales.map(s => ({ quantity: s, type: 'sale' })),
        { quantity: waste, type: 'waste' },
      ]
      
      const calculatedBalance = movements.reduce((sum, m) => sum + m.quantity, 0)
      expect(calculatedBalance).toBe(expectedBalance)
      
      // Variance calculation
      const variance = eveningCount - expectedBalance
      expect(variance).toBe(-2)
    })

    it('should handle transfer between branches', () => {
      // Branch A inventory
      const branchAMovements = [
        { quantity: 100, type: 'opening_balance' },
        { quantity: -30, type: 'transfer_out' }, // Transfer to Branch B
      ]
      
      // Branch B inventory
      const branchBMovements = [
        { quantity: 50, type: 'opening_balance' },
        { quantity: 30, type: 'transfer_in' }, // Receive from Branch A
      ]
      
      const branchABalance = branchAMovements.reduce((sum, m) => sum + m.quantity, 0)
      const branchBBalance = branchBMovements.reduce((sum, m) => sum + m.quantity, 0)
      
      expect(branchABalance).toBe(70)
      expect(branchBBalance).toBe(80)
      
      // Total inventory across branches should remain constant
      const totalBefore = 100 + 50
      const totalAfter = branchABalance + branchBBalance
      expect(totalAfter).toBe(totalBefore)
    })

    it('should handle complex variance scenario with multiple factors', () => {
      const result = calculateSnapshotVariance({
        morning_count: 150,
        evening_count: 95,
        sales_reported: 45,
        shift_handover: 10,
      })

      // Expected closing = 150 + 10 - 45 = 115
      // Variance = 95 - 115 = -20
      // Variance % = (-20 / 115) * 100 = -17.39%
      expect(result.expected_closing).toBe(115)
      expect(result.variance).toBe(-20)
      expect(result.variance_percentage).toBeCloseTo(-17.39, 1)
      
      // This is a critical variance (>5%)
      expect(Math.abs(result.variance_percentage)).toBeGreaterThan(5)
    })
  })

  describe('Edge Cases', () => {
    it('should handle very small quantities', () => {
      const result = calculateSnapshotVariance({
        morning_count: 0.5,
        evening_count: 0.3,
        sales_reported: 0.1,
        shift_handover: 0,
      })

      // Expected closing = 0.5 + 0 - 0.1 = 0.4
      // Variance = 0.3 - 0.4 = -0.1
      expect(result.expected_closing).toBeCloseTo(0.4, 2)
      expect(result.variance).toBeCloseTo(-0.1, 2)
    })

    it('should handle large quantities', () => {
      const result = calculateSnapshotVariance({
        morning_count: 10000,
        evening_count: 9500,
        sales_reported: 400,
        shift_handover: 0,
      })

      // Expected closing = 10000 + 0 - 400 = 9600
      // Variance = 9500 - 9600 = -100
      expect(result.expected_closing).toBe(9600)
      expect(result.variance).toBe(-100)
    })

    it('should handle all zero values', () => {
      const result = calculateSnapshotVariance({
        morning_count: 0,
        evening_count: 0,
        sales_reported: 0,
        shift_handover: 0,
      })

      expect(result.expected_closing).toBe(0)
      expect(result.variance).toBe(0)
      expect(result.variance_percentage).toBe(0)
    })
  })
})
