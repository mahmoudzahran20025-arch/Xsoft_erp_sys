/**
 * Simple Router Implementation
 * 
 * Provides path matching and parameter extraction for HTTP requests.
 * Supports GET, POST, PUT, DELETE, PATCH methods.
 */

import { Env } from './types/env';

export type RouteHandler = (
  request: Request,
  env: Env,
  params: Record<string, string>
) => Promise<Response>;

interface Route {
  method: string;
  pattern: RegExp;
  paramNames: string[];
  handler: RouteHandler;
}

export class Router {
  private routes: Route[] = [];

  /**
   * Register a GET route
   */
  get(path: string, handler: RouteHandler): void {
    this.addRoute('GET', path, handler);
  }

  /**
   * Register a POST route
   */
  post(path: string, handler: RouteHandler): void {
    this.addRoute('POST', path, handler);
  }

  /**
   * Register a PUT route
   */
  put(path: string, handler: RouteHandler): void {
    this.addRoute('PUT', path, handler);
  }

  /**
   * Register a DELETE route
   */
  delete(path: string, handler: RouteHandler): void {
    this.addRoute('DELETE', path, handler);
  }

  /**
   * Register a PATCH route
   */
  patch(path: string, handler: RouteHandler): void {
    this.addRoute('PATCH', path, handler);
  }

  /**
   * Add a route with the specified method
   */
  private addRoute(method: string, path: string, handler: RouteHandler): void {
    const { pattern, paramNames } = this.pathToRegex(path);
    this.routes.push({
      method,
      pattern,
      paramNames,
      handler
    });
  }

  /**
   * Convert path pattern to regex and extract parameter names
   * Example: /api/users/:id -> /^\/api\/users\/([^\/]+)$/ with paramNames: ['id']
   */
  private pathToRegex(path: string): { pattern: RegExp; paramNames: string[] } {
    const paramNames: string[] = [];
    
    // Replace :param with capture groups and collect param names
    const regexPattern = path.replace(/:([a-zA-Z_][a-zA-Z0-9_]*)/g, (_, paramName) => {
      paramNames.push(paramName);
      return '([^/]+)';
    });

    // Escape forward slashes and create regex
    const pattern = new RegExp(`^${regexPattern}$`);
    
    return { pattern, paramNames };
  }

  /**
   * Handle incoming request by matching route and extracting parameters
   */
  async handle(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method;

    // Find matching route
    for (const route of this.routes) {
      if (route.method !== method) {
        continue;
      }

      const match = pathname.match(route.pattern);
      if (match) {
        // Extract path parameters
        const params: Record<string, string> = {};
        route.paramNames.forEach((name, index) => {
          params[name] = match[index + 1];
        });

        // Call handler with extracted params
        return await route.handler(request, env, params);
      }
    }

    // No route matched
    return new Response(
      JSON.stringify({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Route not found'
        }
      }),
      {
        status: 404,
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
  }
}
