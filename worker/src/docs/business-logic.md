# Business Logic & System Functionality Documentation

## Overview
This document outlines the core business logic, data flow, and key implementation details for the Soft Cream ERP System, specifically focusing on Attendance and Task Management. It serves as a reference for backend-frontend interactions and data handling standards.

## 1. Data Consistency & Standards

### Date and Time Handling
 
*   **Database Storage:** All date and time fields are stored as **ISO 8601 strings** (e.g., `2023-10-27T09:00:00.000Z`) in the D1 database (SQLite `TEXT` column). 
    *   *Reasoning:* SQLite does not have a native Date/Time type. Storing as ISO strings preserves timezone information (UTC) and is human-readable.
*   **Backend Processing:** 
    *   API Routes receive date strings from the frontend.
    *   Routes parse these strings into JavaScript `Date` objects (e.g., `new Date(body.due_date)`).
    *   Service layers accept `Date` objects for business logic calculations (e.g., variance, duration).
    *   Service layers convert `Date` objects back to `.toISOString()` before persisting to the database.
*   **Frontend Handling:** 
    *   The API returns dates as ISO 8601 strings.
    *   **Crucial Rule:** The frontend **MUST** parse these strings into `Date` objects (using `new Date(isoString)`) *before* passing them to any formatting library (like `date-fns`). Passing strings directly to `date-fns` `format()` will result in `RangeError: Invalid time value`.

### Database Schema Alignment
*   **Foreign Keys:** D1 does not enforce foreign keys by default. We use `PRAGMA foreign_keys = ON;` in migration/seed scripts where applicable.
*   **Timestamps:** `created_at` and `updated_at` are automatically handled by Drizzle defaults (`new Date().toISOString()`), but strictly verified in service layers.

### Operational Day Logic (Shift Boundaries)
*   **Definition:** The "Operational Day" runs from **09:00 AM** to **07:00 AM** (next day).
*   **Implied Rule:** Use `getOperationalDate()` for all date-based grouping.
    *   Any record timestamped between **00:00 (Midnight)** and **06:59 AM** is legally attributed to the **Previous Calendar Day**.
    *   *Example:* A check-in at 02:30 AM on Tuesday belongs to Monday's shift.
    *   *Reports:* "Today's Sales" includes sales up to 7:00 AM the next morning.

## 2. Attendance System Workflow

### Check-In / Check-Out
1.  **Check-In (`POST /api/attendance/check-in`):**
    *   **Input:** `branch_id`, `notes`.
    *   **Logic:** 
        *   Verifies user exists.
        *   Checks if user is already checked in for the day.
        *   Retrieves user's schedule to determine `status` ('present' vs 'late').
        *   Calculates lateness strictly based on `start_time` in schedule. >15 mins late marks status as 'late'.
    *   **Storage:** records `check_in_time` as ISO string.

2.  **Check-Out (`POST /api/attendance/check-out`):**
    *   **Input:** `attendance_id`, `notes`.
    *   **Logic:**
        *   Calculates `work_hours` (Difference between now and check-in time).
    *   **Storage:** Updates `check_out_time` and `work_hours`.

### Weekly Schedule & Variance
*   **Schedules (`employee_schedules`):** Defined per user and day of week (0-6).
*   **Variance Calculation:** Occurs at Check-In. The system compares the actual check-in time against the scheduled start time.

### Manager Adjustment (Governance)
*   **Endpoint:** `PUT /api/attendance/:id`
*   **Permissions:** Restricted to `Admin`, `Manager`, `OperationsManager`, `HRManager`.
*   **Logic:**
    *   Allows manual override of `check_in_time`, `check_out_time`, and `status`.
    *   Recalculates `work_hours` if times are changed.
    *   Tracks `reviewed_by` (manager ID) and `manager_notes`.
    *   **Penalty System:** Managers can apply `penalty_status` ('warning', 'deduction') and `penalty_amount`.

## 3. Operations & Task Management

### Task Lifecycle
1.  **Creation (`POST /api/tasks`):**
    *   Requires `title`, `branch_id`, `assigned_to`, `due_date`.
    *   `due_date` is stored as ISO string.
    *   Status defaults to `pending`. Priority defaults to `medium`.

2.  **Listing (`GET /api/tasks`):**
    *   Supports filtering by `branch_id`, `status`, `priority`, `assigned_to`.
    *   Returns aggregated counts (pending, completed, overdue).
    *   **Priority Levels:** `low`, `medium`, `high`, `urgent`. Frontend `variants` map must handle all these keys.

## 4. Troubleshooting Common Issues

*   **"RangeError: Invalid time value" (Frontend):**
    *   *Cause:* Passing a string ISO date directly to `date-fns`.
    *   *Fix:* Wrap the variable in `new Date()`. Example: `format(new Date(task.due_date), 'PP')`.

*   **"Access Forbidden" (API):**
    *   *Cause:* Role mismatch.
    *   *Fix:* Verify `role-permission-map.ts` and ensure the user's `role` in the `users` table matches the required permission scope.
