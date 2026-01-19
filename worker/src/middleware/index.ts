/**
 * Middleware exports
 * Central export point for all middleware
 */

export {
  handlePreflight,
  addCorsHeaders,
  corsMiddleware,
} from './cors';

export {
  authenticate,
  requireAuth,
  optionalAuth,
  requirePermission,
  type AuthResult,
  type AuthenticatedRequest,
} from './auth';

export {
  errorHandler,
  asyncHandler,
  APIError,
  ValidationError,
  NotFoundError,
  AuthenticationError,
  AuthorizationError,
  DatabaseError,
} from './error';

export { auditLog } from './audit';
export { preventApprovedModification } from './approval';
