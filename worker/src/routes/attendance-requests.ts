import { Router } from '../router';
import { getDatabase, schema } from '../db';
import { eq, desc } from 'drizzle-orm';
import { getOperationalDate } from '../utils/date-utils';
import { Env } from '../types/env';
import { successResponse, createdResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requireAuth } from '../middleware';

export function registerAttendanceRequestRoutes(router: Router): void {
    /**
     * GET /api/attendance-requests
     * List requests for the current user
     */
    router.get('/api/attendance-requests', requireAuth(async (request: AuthenticatedRequest, _env: Env) => {
        const db = getDatabase();
        const userId = request.userId; // Set by requireAuth
        const userRole = request.role;

        if (!userId) return ErrorResponses.unauthorized('Unauthorized');

        // Get actual user ID
        const [user] = await db.select().from(schema.users).where(eq(schema.users.clerk_id, userId));
        if (!user) return ErrorResponses.notFound('User not found');

        let query = db.select({
            id: schema.attendanceRequests.id,
            user_id: schema.attendanceRequests.user_id,
            branch_id: schema.attendanceRequests.branch_id,
            type: schema.attendanceRequests.type,
            request_date: schema.attendanceRequests.request_date,
            reason: schema.attendanceRequests.reason,
            status: schema.attendanceRequests.status,
            manager_notes: schema.attendanceRequests.manager_notes,
            created_at: schema.attendanceRequests.created_at,
            user_name: schema.users.full_name, // Join user name
        })
            .from(schema.attendanceRequests)
            .leftJoin(schema.users, eq(schema.attendanceRequests.user_id, schema.users.id))
            .orderBy(desc(schema.attendanceRequests.created_at))
            .limit(50);

        // Filter logic
        if (userRole === 'admin') {
            // Admin sees all
        } else if (userRole === 'manager' || userRole === 'general_manager') {
            // Manager sees their branch
            if (user.branch_id) {
                // @ts-ignore
                query.where(eq(schema.attendanceRequests.branch_id, user.branch_id));
            }
        } else {
            // Staff sees only their own
            // @ts-ignore
            query.where(eq(schema.attendanceRequests.user_id, user.id));
        }

        const requests = await query;
        return successResponse(requests);
    }));

    /**
     * POST /api/attendance-requests
     * Create a new exemption request
     */
    router.post('/api/attendance-requests', requireAuth(async (request: AuthenticatedRequest, env: Env) => {
        const db = getDatabase();
        const userId = request.userId;

        if (!userId) return ErrorResponses.unauthorized('Unauthorized');

        let body: any;
        try {
            body = await request.json();
        } catch (e) {
            return ErrorResponses.badRequest('Invalid JSON');
        }

        // Get actual user ID & Branch
        const [user] = await db.select().from(schema.users).where(eq(schema.users.clerk_id, userId));
        if (!user) return ErrorResponses.notFound('User not found');

        // Validate operational date (default to today if not provided)
        let requestDate = body.request_date;
        if (!requestDate) {
            requestDate = getOperationalDate(new Date());
        }

        const [requestItem] = await db.insert(schema.attendanceRequests).values({
            user_id: user.id,
            branch_id: user.branch_id || body.branch_id, // Fallback to body if user has no branch
            type: body.type, // 'late_entry', 'leave', etc.
            request_date: requestDate,
            reason: body.reason,
            status: 'pending',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        }).returning();

        return createdResponse(requestItem);
    }));

    /**
     * PATCH /api/attendance-requests/:id/status
     * Approve or Reject a request (Managers only)
     */
    router.patch('/api/attendance-requests/:id/status', requireAuth(async (request: AuthenticatedRequest, env: Env, params: Record<string, string>) => {
        const db = getDatabase();
        const userId = request.userId;
        const requestId = params.id;

        if (!userId) return ErrorResponses.unauthorized('Unauthorized');

        let body: any;
        try {
            body = await request.json(); // { status: 'approved' | 'rejected', notes: '...' }
        } catch (e) {
            return ErrorResponses.badRequest('Invalid JSON');
        }

        // Get manager user
        const [manager] = await db.select().from(schema.users).where(eq(schema.users.clerk_id, userId));
        if (!manager) return ErrorResponses.notFound('User not found');

        // TODO: Add role check here (Manager/Admin only)
        // For now assuming the UI guards this

        const [updated] = await db.update(schema.attendanceRequests)
            .set({
                status: body.status,
                manager_notes: body.notes,
                reviewed_by: manager.id,
                updated_at: new Date().toISOString()
            })
            .where(eq(schema.attendanceRequests.id, requestId))
            .returning();

        if (!updated) return ErrorResponses.notFound('Request not found');

        return successResponse(updated);
    }));
}
