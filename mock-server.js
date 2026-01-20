/**
 * Simple mock server for testing frontend API calls
 * Run with: node mock-server.js
 */

const express = require('express');
const cors = require('cors');
const app = express();
const port = 8787;

// Middleware
app.use(cors());
app.use(express.json());

// Mock data
const mockBranches = [
  { id: '1', code: 'BR001', name: 'Main Branch', status: 'active' },
  { id: '2', code: 'BR002', name: 'Downtown Branch', status: 'active' }
];

const mockProducts = [
  { id: '1', code: 'PR001', name: 'Soft Cream Vanilla', unit: 'liter', cost_price: 5.00, status: 'active' },
  { id: '2', code: 'PR002', name: 'Soft Cream Chocolate', unit: 'liter', cost_price: 5.50, status: 'active' }
];

// Routes
app.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'healthy', message: 'Mock Server' } });
});

app.get('/api/branches', (req, res) => {
  res.json({ success: true, branches: mockBranches });
});

app.get('/api/products', (req, res) => {
  res.json({ success: true, products: mockProducts });
});

app.get('/api/inventory/branch-balances', (req, res) => {
  const branchId = req.query.branch_id;
  if (!branchId) {
    return res.status(400).json({ success: false, error: 'Branch ID is required' });
  }
  
  const mockBalances = mockProducts.map(product => ({
    product_id: product.id,
    product_code: product.code,
    product_name: product.name,
    current_balance: Math.floor(Math.random() * 100),
    last_movement_at: new Date().toISOString()
  }));
  
  res.json({ success: true, data: mockBalances });
});

// Start server
app.listen(port, () => {
  console.log(`Mock server running on http://localhost:${port}`);
  console.log('Available endpoints:');
  console.log('- GET /health');
  console.log('- GET /api/branches');
  console.log('- GET /api/products');
  console.log('- GET /api/inventory/branch-balances?branch_id=<id>');
});
