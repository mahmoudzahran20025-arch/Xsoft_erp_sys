/**
 * Calculate variance and related metrics for a snapshot
 * Requirements: 5.3, 5.10, 5.11, 5.12
 * 
 * @param data - Snapshot data for calculations
 * @returns Calculated variance metrics
 */
export function calculateSnapshotVariance(data: {
  morning_count: number
  evening_count: number
  sales_reported: number
  shift_handover: number
}) {
  // Expected closing = morning + handover - sales
  const expected_closing =
    data.morning_count + data.shift_handover - data.sales_reported

  // Variance = actual - expected
  const variance = data.evening_count - expected_closing

  // Variance percentage
  const variance_percentage =
    expected_closing !== 0 ? (variance / expected_closing) * 100 : 0

  return {
    expected_closing,
    variance,
    variance_percentage,
  }
}
