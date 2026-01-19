import { describe, it } from 'vitest'
import * as fc from 'fast-check'

describe('Fast-check Property-Based Testing', () => {
  it('should support property-based testing with fast-check', () => {
    fc.assert(
      fc.property(fc.integer(), fc.integer(), (a, b) => {
        return a + b === b + a // commutative property
      }),
      { numRuns: 100 }
    )
  })

  it('should generate random strings', () => {
    fc.assert(
      fc.property(fc.string(), (str) => {
        return str.length >= 0 // strings have non-negative length
      }),
      { numRuns: 100 }
    )
  })
})
