# Inventory ERP System - User Guide

Welcome to the Inventory ERP System! This guide will help you get started and make the most of the system's features.

## Table of Contents

1. [Getting Started](#getting-started)
2. [Dashboard Overview](#dashboard-overview)
3. [Branch Management](#branch-management)
4. [Product Management](#product-management)
5. [Inventory Management](#inventory-management)
6. [Daily Inventory Snapshots](#daily-inventory-snapshots)
7. [Document Management](#document-management)
8. [Point of Sale (POS)](#point-of-sale-pos)
9. [Cash Shift Management](#cash-shift-management)
10. [Sales Reports](#sales-reports)
11. [Employee Attendance](#employee-attendance)
12. [Task Management](#task-management)
13. [Notifications](#notifications)
14. [Settings](#settings)
15. [Tips and Best Practices](#tips-and-best-practices)

## Getting Started

### First Time Login

1. Navigate to the application URL
2. Click "Sign In" or "Sign Up"
3. Enter your email and password
4. Complete email verification if required
5. You'll be redirected to the dashboard

### User Roles

The system has four user roles with different permissions:

| Role | Permissions |
|------|-------------|
| **Admin** | Full access to all features |
| **Manager** | Approve documents, view reports, manage staff |
| **Cashier** | Process sales, manage cash shifts |
| **Staff** | View tasks, record attendance |

### Navigation

- **Sidebar**: Main navigation menu on the left
- **Header**: Branch selector, notifications, user menu
- **Breadcrumbs**: Show your current location
- **Search**: Global search in the header (Ctrl+K)

## Dashboard Overview

The dashboard provides a quick overview of your business:

### Key Performance Indicators (KPIs)

- **Total Inventory Value**: Current value of all inventory
- **Daily Variance**: Inventory discrepancies today
- **Pending Approvals**: Documents awaiting approval
- **Tasks Due**: Tasks due today or overdue

### Activity Timeline

Recent activities across the system:
- Inventory movements
- Document approvals
- Sales transactions
- Task completions

### Quick Actions

- Create new sale
- Record inventory snapshot
- Create document
- Add task

## Branch Management

**Access**: Admin only

### View Branches

1. Navigate to **Branches** in the sidebar
2. View list of all branches
3. Filter by status (Active/Inactive)

### Create Branch

1. Click **Add Branch**
2. Fill in required fields:
   - Branch Code (unique)
   - Branch Name
   - Status
3. Click **Save**

### Edit Branch

1. Click on a branch in the list
2. Click **Edit**
3. Update information
4. Click **Save**

### Branch Selector

Use the branch selector in the header to switch between branches. Your view will update to show data for the selected branch.

## Product Management

**Access**: Admin, Manager

### View Products

1. Navigate to **Products** in the sidebar
2. View product catalog
3. Use search to find products
4. Filter by category or status

### Create Product

1. Click **Add Product**
2. Fill in required fields:
   - Product Code (unique)
   - Product Name
   - Category
   - Unit (e.g., kg, piece, liter)
   - Cost Price
   - Selling Price
   - Reorder Point
3. Click **Save**

### Import Products

1. Click **Import**
2. Download the template
3. Fill in product data
4. Upload the file
5. Review and confirm

### Categories

Organize products into categories:
1. Navigate to **Categories**
2. Create parent categories
3. Create subcategories
4. Assign products to categories

## Inventory Management

**Access**: Admin, Manager

### View Current Inventory

1. Navigate to **Inventory** → **Current Stock**
2. View real-time inventory levels
3. See last movement date
4. Check products below reorder point

### Inventory Grid Features

- **Virtual Scrolling**: Handles large datasets efficiently
- **Search**: Find products quickly
- **Filters**: Filter by category, status, or stock level
- **Export**: Download inventory report

### Movement History

1. Click on a product
2. View **Movement History**
3. See all inventory changes:
   - Date and time
   - Movement type
   - Quantity
   - User who made the change
   - Reference document

### Low Stock Alerts

Products below reorder point are highlighted:
- Red: Critical (0 stock)
- Yellow: Warning (below reorder point)
- Green: Normal

## Daily Inventory Snapshots

**Access**: Admin, Manager, Staff

### Purpose

Daily snapshots help track inventory accuracy by comparing physical counts with system records.

### Create Snapshot

1. Navigate to **Inventory** → **Daily Snapshots**
2. Click **New Snapshot**
3. Select date
4. Enter physical counts:
   - **Morning Count**: Opening inventory
   - **Evening Count**: Closing inventory
5. System auto-calculates:
   - Expected closing
   - Variance
   - Variance percentage

### Understanding Variance

- **Variance** = Evening Count - Expected Closing
- **Positive variance**: More stock than expected
- **Negative variance**: Less stock than expected

### Variance Thresholds

- **Green**: Variance < 2%
- **Yellow**: Variance 2-5% (warning)
- **Red**: Variance > 5% (critical)

### Notes Requirement

If variance exceeds threshold, you must provide notes explaining the discrepancy.

### Approval Workflow

1. Create snapshot (Status: Draft)
2. Review and submit (Status: Pending)
3. Manager approves (Status: Approved)
4. System locks snapshot (Status: Locked)

Once approved, snapshots cannot be edited.

### Variance Report

1. Navigate to **Inventory** → **Variance Report**
2. Select date range
3. View variance trends
4. Identify problem products
5. Export report

## Document Management

**Access**: Admin, Manager

### Document Types

- **Transfer**: Move inventory between branches
- **Return**: Return inventory to supplier
- **Waste**: Record damaged or expired inventory

### Create Document

1. Navigate to **Documents**
2. Click **New Document**
3. Follow the wizard:

#### Step 1: Document Type
- Select document type
- Click **Next**

#### Step 2: Document Details
- Document date
- Source branch
- Destination branch (for transfers)
- Notes
- Click **Next**

#### Step 3: Add Items
- Search and select products
- Enter quantities
- Enter unit prices
- Click **Next**

#### Step 4: Review
- Review all information
- Click **Submit**

### Document Status Flow

1. **Draft**: Being created
2. **Pending**: Awaiting approval
3. **Approved**: Approved by manager
4. **Posted**: Inventory movements created
5. **Locked**: Cannot be modified

### Approve Document

1. Navigate to **Documents**
2. Filter by **Pending**
3. Click on document
4. Review details
5. Click **Approve** or **Reject**

### Transfer Documents

Transfer documents create two movements:
- **Transfer Out**: Reduces source branch inventory
- **Transfer In**: Increases destination branch inventory

## Point of Sale (POS)

**Access**: Admin, Manager, Cashier

### Open Cash Shift

Before processing sales, open a cash shift:
1. Navigate to **POS**
2. Click **Open Shift**
3. Enter opening balance
4. Click **Open**

### Process Sale

1. Navigate to **POS**
2. Search and select products
3. Enter quantities
4. Review cart
5. Click **Checkout**
6. Select payment method:
   - Cash
   - Card
   - Mixed (cash + card)
7. Enter payment amounts
8. Click **Complete Sale**
9. Print receipt (optional)

### POS Features

- **Barcode Scanner**: Scan products (if available)
- **Quick Search**: Find products by name or code
- **Cart Management**: Add, remove, update quantities
- **Customer Name**: Optional customer information
- **Receipt Printing**: Print or email receipts

## Cash Shift Management

**Access**: Admin, Manager, Cashier

### Close Cash Shift

At the end of your shift:
1. Navigate to **Shifts**
2. Click **Close Shift**
3. Count cash in drawer
4. Enter closing balance
5. Review shift summary:
   - Opening balance
   - Total sales
   - Total expenses
   - Expected closing
   - Actual closing
   - Variance
6. Add notes if variance exceeds threshold
7. Click **Close Shift**

### Record Expenses

During your shift:
1. Click **Add Expense**
2. Enter amount
3. Select category
4. Add notes
5. Click **Save**

### Shift Report

1. Navigate to **Shifts**
2. Click on a shift
3. View detailed report:
   - All sales
   - All expenses
   - Cash reconciliation
   - Variance analysis

## Sales Reports

**Access**: Admin, Manager

### View Sales Reports

1. Navigate to **Reports** → **Sales**
2. Select date range
3. View metrics:
   - Total sales
   - Sales by product
   - Sales by category
   - Sales by payment method
   - Sales by cashier

### Charts and Visualizations

- **Sales Trend**: Line chart showing sales over time
- **Top Products**: Bar chart of best-selling products
- **Payment Methods**: Pie chart of payment distribution
- **Sales by Hour**: Identify peak hours

### Export Reports

1. Click **Export**
2. Choose format:
   - CSV (for Excel)
   - PDF (for printing)
3. Download file

## Employee Attendance

**Access**: Admin, Manager, Staff

### Check In

1. Navigate to **Attendance**
2. Click **Check In**
3. System records timestamp
4. Status set to "Present"

### Check Out

1. Navigate to **Attendance**
2. Click **Check Out**
3. System records timestamp
4. Work hours calculated automatically

### View Attendance

1. Navigate to **Attendance**
2. View calendar with attendance records
3. Color coding:
   - Green: Present
   - Yellow: Late
   - Red: Absent
   - Blue: Half day

### Manual Adjustment (Manager Only)

1. Click on attendance record
2. Click **Adjust**
3. Update times or status
4. Add notes
5. Click **Save**

### Attendance Reports

1. Navigate to **Reports** → **Attendance**
2. Select date range
3. View:
   - Total work hours
   - Late check-ins
   - Absences
   - Attendance percentage

## Task Management

**Access**: All users

### View Tasks

1. Navigate to **Tasks**
2. View tasks assigned to you
3. Filter by:
   - Status (Pending, In Progress, Completed)
   - Priority (Low, Medium, High)
   - Due date

### Create Task (Manager Only)

1. Click **New Task**
2. Fill in details:
   - Title
   - Description
   - Assign to user
   - Due date
   - Priority
3. Click **Save**

### Update Task Status

1. Click on a task
2. Change status:
   - Pending → In Progress
   - In Progress → Completed
3. Add notes
4. Click **Save**

### Task Notifications

You'll receive notifications when:
- A task is assigned to you
- A task is due soon
- A task is overdue

## Notifications

**Access**: All users

### Notification Center

1. Click the bell icon in the header
2. View recent notifications
3. Click on notification to view details
4. Mark as read

### Notification Types

- **Approval Required**: Document needs your approval
- **Variance Alert**: High inventory variance detected
- **Low Stock**: Product below reorder point
- **Task Assigned**: New task assigned to you
- **Shift Variance**: Cash shift variance exceeds threshold

### Notification Settings

1. Navigate to **Settings** → **Notifications**
2. Configure preferences:
   - Email notifications
   - In-app notifications
   - Notification frequency

## Settings

**Access**: Admin

### System Settings

1. Navigate to **Settings**
2. Configure:
   - Variance thresholds
   - Reorder point defaults
   - Shift variance tolerance
   - Business hours
   - Currency settings

### User Management

1. Navigate to **Settings** → **Users**
2. View all users
3. Edit user roles
4. Activate/deactivate users

### Audit Log

1. Navigate to **Settings** → **Audit Log**
2. View all system changes
3. Filter by:
   - User
   - Action type
   - Date range
   - Entity type

## Tips and Best Practices

### Inventory Management

✅ **Do**:
- Perform daily physical counts
- Investigate variances immediately
- Keep reorder points updated
- Review movement history regularly

❌ **Don't**:
- Skip daily snapshots
- Ignore variance alerts
- Delay document approvals
- Forget to record waste

### Cash Management

✅ **Do**:
- Count cash carefully
- Record all expenses
- Close shifts daily
- Investigate variances

❌ **Don't**:
- Leave shifts open overnight
- Forget to record expenses
- Ignore cash variances
- Mix personal and business cash

### Data Entry

✅ **Do**:
- Double-check quantities
- Use consistent units
- Add notes for unusual transactions
- Save work frequently

❌ **Don't**:
- Rush data entry
- Skip required fields
- Use inconsistent naming
- Forget to save changes

### Security

✅ **Do**:
- Log out when finished
- Use strong passwords
- Report suspicious activity
- Keep credentials private

❌ **Don't**:
- Share your password
- Leave computer unattended
- Use public computers
- Write down passwords

## Keyboard Shortcuts

- **Ctrl+K**: Global search
- **Ctrl+S**: Save (in forms)
- **Esc**: Close dialogs
- **Tab**: Navigate between fields
- **Enter**: Submit forms

## Getting Help

### In-App Help

- **Tooltips**: Hover over fields for help
- **Help Icon**: Click ? icon for context help
- **Documentation**: Access from user menu

### Support

- **Email**: support@example.com
- **Phone**: +1-234-567-8900
- **Hours**: Monday-Friday, 9 AM - 5 PM

### Training

- **Video Tutorials**: Available in Help Center
- **User Manual**: Downloadable PDF
- **Live Training**: Contact support to schedule

## Frequently Asked Questions

### Q: How do I reset my password?

A: Click "Forgot Password" on the login page and follow the instructions.

### Q: Why can't I edit a document?

A: Documents cannot be edited once approved. Contact your manager to reject and recreate.

### Q: How do I fix an inventory error?

A: Create an adjustment document with the correct quantity.

### Q: Can I delete a sale?

A: No, sales cannot be deleted. Contact your manager for corrections.

### Q: How often should I perform inventory counts?

A: Daily counts are recommended for accurate tracking.

### Q: What if I forget to close my shift?

A: Contact your manager to close the shift manually.

---

**Last Updated**: January 19, 2026
**Version**: 1.0.0

For additional help, contact your system administrator or support team.
