/**
 * Simple mock server using Node.js built-in modules
 * Run with: node simple-mock-server.js
 */

const http = require('http');

// Mock data
const mockBranches = [
  { id: '1', code: 'BR001', name: 'Main Branch', status: 'active' },
  { id: '2', code: 'BR002', name: 'Downtown Branch', status: 'active' }
];

const mockProducts = [
  { id: '1', code: 'PR001', name: 'Soft Cream Vanilla', unit: 'liter', cost_price: 5.00, status: 'active' },
  { id: '2', code: 'PR002', name: 'Soft Cream Chocolate', unit: 'liter', cost_price: 5.50, status: 'active' }
];

// Helper function to set CORS headers
function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

// Helper function to send JSON response
function sendJson(res, data, statusCode = 200) {
  setCorsHeaders(res);
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

// Request handler
const server = http.createServer((req, res) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    setCorsHeaders(res);
    res.writeHead(200);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://localhost:8787`);
  const path = url.pathname;
  const method = req.method;

  console.log(`${method} ${path}`);

  // Route handling
  if (path === '/health' && method === 'GET') {
    sendJson(res, { success: true, data: { status: 'healthy', message: 'Mock Server' } });
  }
  else if (path === '/api/branches' && method === 'GET') {
    sendJson(res, { success: true, branches: mockBranches });
  }
  else if (path === '/api/products' && method === 'GET') {
    sendJson(res, { success: true, products: mockProducts });
  }
  else if (path === '/api/inventory/branch-balances' && method === 'GET') {
    const branchId = url.searchParams.get('branch_id');
    if (!branchId) {
      sendJson(res, { success: false, error: 'Branch ID is required' }, 400);
      return;
    }
    
    const mockBalances = mockProducts.map(product => ({
      product_id: product.id,
      product_code: product.code,
      product_name: product.name,
      current_balance: Math.floor(Math.random() * 100),
      last_movement_at: new Date().toISOString()
    }));
    
    sendJson(res, { success: true, data: mockBalances });
  }
  else {
    sendJson(res, { success: false, error: 'Route not found' }, 404);
  }
});

const PORT = 8787;
server.listen(PORT, () => {
  console.log(`Mock server running on http://localhost:${PORT}`);
  console.log('Available endpoints:');
  console.log('- GET /health');
  console.log('- GET /api/branches');
  console.log('- GET /api/products');
  console.log('- GET /api/inventory/branch-balances?branch_id=<id>');
});
