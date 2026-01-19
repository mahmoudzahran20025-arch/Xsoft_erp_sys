import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'
import html2canvas from 'html2canvas'
import { format } from 'date-fns'

// ============================================================================
// TYPES
// ============================================================================

interface VarianceData {
  date: string
  product_name: string
  product_code: string
  variance: number
  variance_percentage: number
  expected_closing: number
  evening_count: number
  status: 'normal' | 'warning' | 'critical'
}

interface ExportSummary {
  totalItems: number
  avgVariancePercentage: number
  criticalCount: number
  warningCount: number
  normalCount: number
}

interface ExcelExportOptions {
  data: VarianceData[]
  filename: string
  sheetName: string
  summary: ExportSummary
  dateRange: { from: Date; to: Date }
}

interface PDFExportOptions {
  data: VarianceData[]
  filename: string
  title: string
  summary: ExportSummary
  dateRange: { from: Date; to: Date }
  topVariances: VarianceData[]
}

// ============================================================================
// CSV EXPORT
// ============================================================================

export function exportToCSV(data: any[], filename: string): void {
  if (!data || data.length === 0) {
    throw new Error('No data to export')
  }

  // Get headers from first object
  const headers = Object.keys(data[0])

  // Create CSV content
  const csvContent = [
    headers.join(','), // Header row
    ...data.map((row) =>
      headers.map((header) => {
        const value = row[header]
        // Handle values that contain commas or quotes
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`
        }
        return value
      }).join(',')
    ),
  ].join('\n')

  // Create blob and download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${filename}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

// ============================================================================
// EXCEL EXPORT
// ============================================================================

export async function exportToExcel(options: ExcelExportOptions): Promise<void> {
  const { data, filename, sheetName, summary, dateRange } = options

  // Create workbook
  const wb = XLSX.utils.book_new()

  // Summary data
  const summaryData = [
    ['Variance Report Summary'],
    [''],
    ['Report Period', `${format(dateRange.from, 'yyyy-MM-dd')} to ${format(dateRange.to, 'yyyy-MM-dd')}`],
    ['Generated On', format(new Date(), 'yyyy-MM-dd HH:mm:ss')],
    [''],
    ['Total Items', summary.totalItems],
    ['Average Variance %', `${summary.avgVariancePercentage.toFixed(2)}%`],
    ['Critical Issues', summary.criticalCount],
    ['Warnings', summary.warningCount],
    ['Normal', summary.normalCount],
    [''],
    [''],
  ]

  // Table headers
  const headers = [
    'Date',
    'Product Code',
    'Product Name',
    'Expected Closing',
    'Evening Count',
    'Variance',
    'Variance %',
    'Status',
  ]

  // Table data
  const tableData = data.map((item) => [
    item.date,
    item.product_code,
    item.product_name,
    item.expected_closing.toFixed(2),
    item.evening_count.toFixed(2),
    item.variance.toFixed(2),
    `${item.variance_percentage.toFixed(2)}%`,
    item.status.toUpperCase(),
  ])

  // Combine all data
  const wsData = [...summaryData, headers, ...tableData]

  // Create worksheet
  const ws = XLSX.utils.aoa_to_sheet(wsData)

  // Set column widths
  ws['!cols'] = [
    { wch: 12 }, // Date
    { wch: 15 }, // Product Code
    { wch: 30 }, // Product Name
    { wch: 15 }, // Expected Closing
    { wch: 15 }, // Evening Count
    { wch: 12 }, // Variance
    { wch: 12 }, // Variance %
    { wch: 10 }, // Status
  ]

  // Apply conditional formatting colors
  const headerRow = summaryData.length
  for (let i = 0; i < tableData.length; i++) {
    const rowIndex = headerRow + 1 + i
    const status = data[i].status

    // Status cell styling
    const statusCell = XLSX.utils.encode_cell({ r: rowIndex, c: 7 })
    if (!ws[statusCell]) continue

    // Add cell style based on status
    if (status === 'critical') {
      ws[statusCell].s = {
        fill: { fgColor: { rgb: 'FFEF4444' } },
        font: { color: { rgb: 'FFFFFFFF' }, bold: true },
      }
    } else if (status === 'warning') {
      ws[statusCell].s = {
        fill: { fgColor: { rgb: 'FFFBBF24' } },
        font: { bold: true },
      }
    } else {
      ws[statusCell].s = {
        fill: { fgColor: { rgb: 'FF22C55E' } },
        font: { color: { rgb: 'FFFFFFFF' } },
      }
    }
  }

  // Add worksheet to workbook
  XLSX.utils.book_append_sheet(wb, ws, sheetName)

  // Generate and download file
  XLSX.writeFile(wb, `${filename}.xlsx`)
}

// ============================================================================
// PDF EXPORT
// ============================================================================

export async function exportToPDF(options: PDFExportOptions): Promise<void> {
  const { filename, title, summary, dateRange, topVariances } = options

  // Create PDF document
  const doc = new jsPDF()

  // Add company logo (placeholder - you can add actual logo)
  // doc.addImage(logoData, 'PNG', 15, 10, 30, 30)

  // Add title
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.text(title, 15, 20)

  // Add date range
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(
    `Report Period: ${format(dateRange.from, 'yyyy-MM-dd')} to ${format(dateRange.to, 'yyyy-MM-dd')}`,
    15,
    28
  )
  doc.text(`Generated: ${format(new Date(), 'yyyy-MM-dd HH:mm:ss')}`, 15, 34)

  // Add summary section
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Summary', 15, 45)

  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  const summaryY = 52
  doc.text(`Total Items: ${summary.totalItems}`, 15, summaryY)
  doc.text(
    `Average Variance: ${summary.avgVariancePercentage.toFixed(2)}%`,
    15,
    summaryY + 6
  )
  doc.text(`Critical Issues: ${summary.criticalCount}`, 15, summaryY + 12)
  doc.text(`Warnings: ${summary.warningCount}`, 15, summaryY + 18)
  doc.text(`Normal: ${summary.normalCount}`, 15, summaryY + 24)

  // Add top variances table
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Top Variances', 15, summaryY + 35)

  autoTable(doc, {
    startY: summaryY + 40,
    head: [
      [
        'Date',
        'Product',
        'Expected',
        'Actual',
        'Variance',
        'Variance %',
        'Status',
      ],
    ],
    body: topVariances.map((item) => [
      item.date,
      `${item.product_code}\n${item.product_name}`,
      item.expected_closing.toFixed(2),
      item.evening_count.toFixed(2),
      item.variance.toFixed(2),
      `${item.variance_percentage.toFixed(2)}%`,
      item.status.toUpperCase(),
    ]),
    styles: {
      fontSize: 8,
      cellPadding: 2,
    },
    headStyles: {
      fillColor: [30, 64, 175], // Blue
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 45 },
      2: { cellWidth: 20 },
      3: { cellWidth: 20 },
      4: { cellWidth: 20 },
      5: { cellWidth: 22 },
      6: { cellWidth: 20 },
    },
    didParseCell: (data) => {
      // Apply conditional formatting to status column
      if (data.column.index === 6 && data.section === 'body') {
        const status = topVariances[data.row.index]?.status
        if (status === 'critical') {
          data.cell.styles.fillColor = [239, 68, 68] // Red
          data.cell.styles.textColor = [255, 255, 255]
          data.cell.styles.fontStyle = 'bold'
        } else if (status === 'warning') {
          data.cell.styles.fillColor = [251, 191, 36] // Yellow
          data.cell.styles.textColor = [0, 0, 0]
          data.cell.styles.fontStyle = 'bold'
        } else {
          data.cell.styles.fillColor = [34, 197, 94] // Green
          data.cell.styles.textColor = [255, 255, 255]
        }
      }
    },
  })

  // Add page numbers
  const pageCount = doc.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.text(
      `Page ${i} of ${pageCount}`,
      doc.internal.pageSize.getWidth() / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: 'center' }
    )
  }

  // Save PDF
  doc.save(`${filename}.pdf`)
}

// ============================================================================
// CHART IMAGE EXPORT
// ============================================================================

export async function exportChartAsPNG(
  chartElement: HTMLElement,
  filename: string
): Promise<void> {
  try {
    // Convert chart to canvas
    const canvas = await html2canvas(chartElement, {
      backgroundColor: '#ffffff',
      scale: 2, // Higher quality
      logging: false,
    })

    // Convert canvas to blob
    canvas.toBlob((blob) => {
      if (!blob) {
        throw new Error('Failed to create image blob')
      }

      // Create download link
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${filename}.png`
      a.click()
      URL.revokeObjectURL(url)
    }, 'image/png')
  } catch (error) {
    console.error('Error exporting chart:', error)
    throw error
  }
}
