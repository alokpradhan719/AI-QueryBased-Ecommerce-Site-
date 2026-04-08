const express  = require('express');
const router   = express.Router();
const auth     = require('../middleware/auth');
const { aiLimit } = require('../middleware/rateLimit');

const authCtrl  = require('../controllers/authController');
const dashCtrl  = require('../controllers/dashboardController');
const invCtrl   = require('../controllers/inventoryController');
const ordCtrl   = require('../controllers/ordersController');
const custCtrl  = require('../controllers/customersController');
const aiCtrl    = require('../controllers/aiController');

// ── Auth (public) ────────────────────────────────────────────────────────────
router.post('/auth/login', authCtrl.login);

// ── Health (public) ──────────────────────────────────────────────────────────
router.get('/health', (req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// ── Protected routes ─────────────────────────────────────────────────────────
router.use(auth);

// Dashboard
router.get('/dashboard/kpis',                dashCtrl.getKPIs);
router.get('/dashboard/revenue-by-category', dashCtrl.getRevenueByCategory);
router.get('/dashboard/revenue-by-region',   dashCtrl.getRevenueByRegion);
router.get('/dashboard/top-products',        dashCtrl.getTopProducts);
router.get('/dashboard/recent-orders',       dashCtrl.getRecentOrders);

// Inventory
router.get('/inventory',         invCtrl.getInventory);
router.get('/inventory/alerts',  invCtrl.getAlerts);

// Orders
router.get('/orders',               ordCtrl.getOrders);
router.get('/orders/stats/summary', ordCtrl.getOrderStats);

// Customers
router.get('/customers',      custCtrl.getCustomers);
router.get('/customers/:id',  custCtrl.getCustomerById);

// AI
router.post('/ai/query',       aiLimit, aiCtrl.aiQuery);
router.get ('/ai/suggestions',          aiCtrl.getSuggestions);

module.exports = router;
