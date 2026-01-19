# Cloudflare Worker API Documentation

## Overview

The Cloudflare Worker API provides RESTful endpoints for the Soft Cream ERP system. All endpoints return JSON responses and require authentication unless otherwise specified.

## Base URL

- **Development**: `http://localhost:8787`
- **Production**: `https://your-worker.your-subdomain.workers.dev`

## Authentication

Most endpoints require authentication using Clerk JWT tokens.

### Headers

```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

### Authentication Flow

1. User authenticates with Clerk on the frontend
2. Frontend receives JWT token
3. Include token in `Authorization` header for API requests
4. Worker validates token and extracts user information

### Error Responses

- `401 Unauthorized` - Missing or invalid token
- `403 Forbidden` - Insufficient permissions

## Response Format

### Success Response

```json
{
  "success": true,
  "data": { ... }
}
```

### Error Response

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message",
    "details": { ... }
  }
}
```

### Paginated Response

```json
{
  "success": true,
  "data": [ ... ],
  "meta": {
    "page": 1,
    "limit": 50,
    "total": 150
  }
}
```

## Error Codes

| Code | Description |
|------|-------------|
| `AUTH_REQUIRED` | Authentication is required |
| `AUTH_INVALID` | Invalid authentication token |
| `NOT_FOUND` | Resource not found |
| `VALIDATION_ERROR` | Input validation failed |
| `DATABASE_ERROR` | Database operation failed |
| `INTERNAL_ERROR` | Internal server error |

## Endpoints

### Health Check

#### GET /health

Check API health status.

**Authentication**: Not required

**Response**:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2026-01-19T10:00:00Z"
  }
}
```

---

## Branches

### List Branches

#### GET /api/branches

Get all branches.

**Authentication**: Required

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "branch-1",
      "name": "Main Branch",
      "code": "MB001",
      "address": "123 Main St",
      "phone": "+1234567890",
      "email": "main@example.com",
      "is_active": true,
      "created_at": "2026-01-01T00:00:00Z",
      "updated_at": "2026-01-01T00:00:00Z"
    }
  ]
}
```

### Get Branch

#### GET /api/branches/:id

Get a single branch by ID.

**Authentication**: Required

**Parameters**:
- `id` (path) - Branch ID

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "branch-1",
    "name": "Main Branch",
    "code": "MB001",
    "address": "123 Main St",
    "phone": "+1234567890",
    "email": "main@example.com",
    "is_active": true,
    "created_at": "2026-01-01T00:00:00Z",
    "updated_at": "2026-01-01T00:00:00Z"
  }
}
```

### Create Branch

#### POST /api/branches

Create a new branch.

**Authentication**: Required

**Request Body**:
```json
{
  "name": "New Branch",
  "code": "NB001",
  "address": "456 New St",
  "phone": "+1234567890",
  "email": "new@example.com",
  "is_active": true
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "branch-2",
    "name": "New Branch",
    "code": "NB001",
    "address": "456 New St",
    "phone": "+1234567890",
    "email": "new@example.com",
    "is_active": true,
    "created_at": "2026-01-19T10:00:00Z",
    "updated_at": "2026-01-19T10:00:00Z"
  }
}
```

### Update Branch

#### PUT /api/branches/:id

Update an existing branch.

**Authentication**: Required

**Parameters**:
- `id` (path) - Branch ID

**Request Body**:
```json
{
  "name": "Updated Branch",
  "address": "789 Updated St"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "branch-1",
    "name": "Updated Branch",
    "code": "MB001",
    "address": "789 Updated St",
    "phone": "+1234567890",
    "email": "main@example.com",
    "is_active": true,
    "created_at": "2026-01-01T00:00:00Z",
    "updated_at": "2026-01-19T10:00:00Z"
  }
}
```

### Delete Branch

#### DELETE /api/branches/:id

Delete a branch.

**Authentication**: Required

**Parameters**:
- `id` (path) - Branch ID

**Response**:
```json
{
  "success": true,
  "data": null
}
```

---

## Products

### List Products

#### GET /api/products

Get all products with optional filtering and pagination.

**Authentication**: Required

**Query Parameters**:
- `page` (optional) - Page number (default: 1)
- `limit` (optional) - Items per page (default: 50)
- `category_id` (optional) - Filter by category ID
- `branch_id` (optional) - Filter by branch ID

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "product-1",
      "name": "Ice Cream Cone",
      "sku": "IC001",
      "barcode": "1234567890",
      "category_id": "cat-1",
      "description": "Vanilla ice cream cone",
      "unit_price": 2.50,
      "cost_price": 1.00,
      "is_active": true,
      "created_at": "2026-01-01T00:00:00Z",
      "updated_at": "2026-01-01T00:00:00Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 50,
    "total": 100
  }
}
```

### Get Product

#### GET /api/products/:id

Get a single product by ID.

**Authentication**: Required

**Parameters**:
- `id` (path) - Product ID

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "product-1",
    "name": "Ice Cream Cone",
    "sku": "IC001",
    "barcode": "1234567890",
    "category_id": "cat-1",
    "description": "Vanilla ice cream cone",
    "unit_price": 2.50,
    "cost_price": 1.00,
    "is_active": true,
    "created_at": "2026-01-01T00:00:00Z",
    "updated_at": "2026-01-01T00:00:00Z"
  }
}
```

### Create Product

#### POST /api/products

Create a new product.

**Authentication**: Required

**Request Body**:
```json
{
  "name": "New Product",
  "sku": "NP001",
  "barcode": "9876543210",
  "category_id": "cat-1",
  "description": "New product description",
  "unit_price": 5.00,
  "cost_price": 2.50,
  "is_active": true
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "product-2",
    "name": "New Product",
    "sku": "NP001",
    "barcode": "9876543210",
    "category_id": "cat-1",
    "description": "New product description",
    "unit_price": 5.00,
    "cost_price": 2.50,
    "is_active": true,
    "created_at": "2026-01-19T10:00:00Z",
    "updated_at": "2026-01-19T10:00:00Z"
  }
}
```

### Update Product

#### PUT /api/products/:id

Update an existing product.

**Authentication**: Required

**Parameters**:
- `id` (path) - Product ID

**Request Body**:
```json
{
  "name": "Updated Product",
  "unit_price": 6.00
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "product-1",
    "name": "Updated Product",
    "sku": "IC001",
    "barcode": "1234567890",
    "category_id": "cat-1",
    "description": "Vanilla ice cream cone",
    "unit_price": 6.00,
    "cost_price": 1.00,
    "is_active": true,
    "created_at": "2026-01-01T00:00:00Z",
    "updated_at": "2026-01-19T10:00:00Z"
  }
}
```

### Delete Product

#### DELETE /api/products/:id

Delete a product.

**Authentication**: Required

**Parameters**:
- `id` (path) - Product ID

**Response**:
```json
{
  "success": true,
  "data": null
}
```

---

## Categories

### List Categories

#### GET /api/categories

Get all categories (hierarchical structure).

**Authentication**: Required

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "cat-1",
      "name": "Desserts",
      "parent_id": null,
      "description": "Sweet treats",
      "is_active": true,
      "created_at": "2026-01-01T00:00:00Z",
      "updated_at": "2026-01-01T00:00:00Z"
    },
    {
      "id": "cat-2",
      "name": "Ice Cream",
      "parent_id": "cat-1",
      "description": "Frozen desserts",
      "is_active": true,
      "created_at": "2026-01-01T00:00:00Z",
      "updated_at": "2026-01-01T00:00:00Z"
    }
  ]
}
```

### Get Category

#### GET /api/categories/:id

Get a single category by ID.

**Authentication**: Required

**Parameters**:
- `id` (path) - Category ID

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "cat-1",
    "name": "Desserts",
    "parent_id": null,
    "description": "Sweet treats",
    "is_active": true,
    "created_at": "2026-01-01T00:00:00Z",
    "updated_at": "2026-01-01T00:00:00Z"
  }
}
```

### Create Category

#### POST /api/categories

Create a new category.

**Authentication**: Required

**Request Body**:
```json
{
  "name": "New Category",
  "parent_id": "cat-1",
  "description": "Category description",
  "is_active": true
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "cat-3",
    "name": "New Category",
    "parent_id": "cat-1",
    "description": "Category description",
    "is_active": true,
    "created_at": "2026-01-19T10:00:00Z",
    "updated_at": "2026-01-19T10:00:00Z"
  }
}
```

### Update Category

#### PUT /api/categories/:id

Update an existing category.

**Authentication**: Required

**Parameters**:
- `id` (path) - Category ID

**Request Body**:
```json
{
  "name": "Updated Category",
  "description": "Updated description"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "cat-1",
    "name": "Updated Category",
    "parent_id": null,
    "description": "Updated description",
    "is_active": true,
    "created_at": "2026-01-01T00:00:00Z",
    "updated_at": "2026-01-19T10:00:00Z"
  }
}
```

### Delete Category

#### DELETE /api/categories/:id

Delete a category.

**Authentication**: Required

**Parameters**:
- `id` (path) - Category ID

**Response**:
```json
{
  "success": true,
  "data": null
}
```

---

## Inventory

### List Inventory

#### GET /api/inventory

Get inventory items with optional filtering.

**Authentication**: Required

**Query Parameters**:
- `branch_id` (optional) - Filter by branch ID
- `product_id` (optional) - Filter by product ID

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "inv-1",
      "product_id": "product-1",
      "branch_id": "branch-1",
      "quantity": 100,
      "min_quantity": 10,
      "max_quantity": 500,
      "reorder_point": 20,
      "last_counted_at": "2026-01-15T00:00:00Z",
      "created_at": "2026-01-01T00:00:00Z",
      "updated_at": "2026-01-19T10:00:00Z"
    }
  ]
}
```

### Get Inventory Item

#### GET /api/inventory/:id

Get a single inventory item by ID.

**Authentication**: Required

**Parameters**:
- `id` (path) - Inventory ID

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "inv-1",
    "product_id": "product-1",
    "branch_id": "branch-1",
    "quantity": 100,
    "min_quantity": 10,
    "max_quantity": 500,
    "reorder_point": 20,
    "last_counted_at": "2026-01-15T00:00:00Z",
    "created_at": "2026-01-01T00:00:00Z",
    "updated_at": "2026-01-19T10:00:00Z"
  }
}
```

### Adjust Stock

#### POST /api/inventory/adjust

Adjust inventory stock levels.

**Authentication**: Required

**Request Body**:
```json
{
  "product_id": "product-1",
  "branch_id": "branch-1",
  "quantity_change": 50,
  "reason": "restock",
  "notes": "Weekly restock"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "movement-1",
    "product_id": "product-1",
    "branch_id": "branch-1",
    "quantity_change": 50,
    "reason": "restock",
    "notes": "Weekly restock",
    "created_by": "user-1",
    "created_at": "2026-01-19T10:00:00Z"
  }
}
```

### Get Inventory Movements

#### GET /api/inventory/movements

Get inventory movement history.

**Authentication**: Required

**Query Parameters**:
- `product_id` (optional) - Filter by product ID
- `branch_id` (optional) - Filter by branch ID
- `start_date` (optional) - Filter by start date
- `end_date` (optional) - Filter by end date

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "movement-1",
      "product_id": "product-1",
      "branch_id": "branch-1",
      "quantity_change": 50,
      "reason": "restock",
      "notes": "Weekly restock",
      "created_by": "user-1",
      "created_at": "2026-01-19T10:00:00Z"
    }
  ]
}
```

---

## Sales

### List Sales

#### GET /api/sales

Get all sales with optional filtering.

**Authentication**: Required

**Query Parameters**:
- `branch_id` (optional) - Filter by branch ID
- `start_date` (optional) - Filter by start date
- `end_date` (optional) - Filter by end date
- `page` (optional) - Page number (default: 1)
- `limit` (optional) - Items per page (default: 50)

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "sale-1",
      "branch_id": "branch-1",
      "total_amount": 25.00,
      "payment_method": "cash",
      "status": "completed",
      "created_by": "user-1",
      "created_at": "2026-01-19T10:00:00Z",
      "items": [
        {
          "product_id": "product-1",
          "quantity": 10,
          "unit_price": 2.50,
          "total": 25.00
        }
      ]
    }
  ],
  "meta": {
    "page": 1,
    "limit": 50,
    "total": 200
  }
}
```

### Get Sale

#### GET /api/sales/:id

Get a single sale by ID.

**Authentication**: Required

**Parameters**:
- `id` (path) - Sale ID

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "sale-1",
    "branch_id": "branch-1",
    "total_amount": 25.00,
    "payment_method": "cash",
    "status": "completed",
    "created_by": "user-1",
    "created_at": "2026-01-19T10:00:00Z",
    "items": [
      {
        "product_id": "product-1",
        "quantity": 10,
        "unit_price": 2.50,
        "total": 25.00
      }
    ]
  }
}
```

### Create Sale

#### POST /api/sales

Create a new sale (automatically updates inventory).

**Authentication**: Required

**Request Body**:
```json
{
  "branch_id": "branch-1",
  "payment_method": "cash",
  "items": [
    {
      "product_id": "product-1",
      "quantity": 10,
      "unit_price": 2.50
    }
  ]
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "sale-2",
    "branch_id": "branch-1",
    "total_amount": 25.00,
    "payment_method": "cash",
    "status": "completed",
    "created_by": "user-1",
    "created_at": "2026-01-19T10:00:00Z",
    "items": [
      {
        "product_id": "product-1",
        "quantity": 10,
        "unit_price": 2.50,
        "total": 25.00
      }
    ]
  }
}
```

---

## Reports

### Sales Report

#### GET /api/reports/sales

Get sales report with aggregated data.

**Authentication**: Required

**Query Parameters**:
- `branch_id` (optional) - Filter by branch ID
- `start_date` (required) - Start date (YYYY-MM-DD)
- `end_date` (required) - End date (YYYY-MM-DD)
- `group_by` (optional) - Group by: day, week, month (default: day)

**Response**:
```json
{
  "success": true,
  "data": {
    "total_sales": 5000.00,
    "total_transactions": 200,
    "average_transaction": 25.00,
    "by_period": [
      {
        "period": "2026-01-19",
        "sales": 250.00,
        "transactions": 10
      }
    ],
    "by_payment_method": [
      {
        "method": "cash",
        "amount": 3000.00,
        "count": 120
      },
      {
        "method": "card",
        "amount": 2000.00,
        "count": 80
      }
    ]
  }
}
```

### Inventory Report

#### GET /api/reports/inventory

Get inventory report with stock levels.

**Authentication**: Required

**Query Parameters**:
- `branch_id` (optional) - Filter by branch ID
- `low_stock` (optional) - Show only low stock items (boolean)

**Response**:
```json
{
  "success": true,
  "data": {
    "total_products": 50,
    "low_stock_items": 5,
    "out_of_stock_items": 2,
    "total_value": 10000.00,
    "items": [
      {
        "product_id": "product-1",
        "product_name": "Ice Cream Cone",
        "branch_id": "branch-1",
        "quantity": 100,
        "min_quantity": 10,
        "status": "normal"
      }
    ]
  }
}
```

### Dashboard Metrics

#### GET /api/reports/dashboard

Get dashboard metrics and KPIs.

**Authentication**: Required

**Query Parameters**:
- `branch_id` (optional) - Filter by branch ID

**Response**:
```json
{
  "success": true,
  "data": {
    "today_sales": 500.00,
    "today_transactions": 20,
    "low_stock_count": 5,
    "out_of_stock_count": 2,
    "active_branches": 3,
    "total_products": 50,
    "recent_sales": [
      {
        "id": "sale-1",
        "amount": 25.00,
        "created_at": "2026-01-19T10:00:00Z"
      }
    ]
  }
}
```

---

## Rate Limiting

The API implements rate limiting to prevent abuse:

- **Authenticated requests**: 1000 requests per minute
- **Unauthenticated requests**: 100 requests per minute

Rate limit headers are included in responses:
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1642593600
```

## CORS

The API supports CORS for configured origins. Preflight OPTIONS requests are handled automatically.

## Versioning

The API currently uses implicit versioning. Future versions will use URL-based versioning (e.g., `/v2/api/...`).

## Support

For API support, please contact the development team or refer to the main project documentation.
