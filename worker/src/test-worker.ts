/**
 * Simple test worker
 */

export default {
  async fetch(request: Request, env: any, ctx: ExecutionContext): Promise<Response> {
    return new Response('Hello from test worker!');
  },
};
