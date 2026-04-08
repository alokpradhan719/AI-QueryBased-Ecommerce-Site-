const { pool } = require('../config/db');

async function getKPIs(req, res) {
  try {
    const [[rev]]   = await pool.query(`SELECT COALESCE(SUM(total_amount),0) AS total_revenue, COUNT(*) AS total_orders FROM ORDERS`);
    const [[paid]]  = await pool.query(`SELECT COALESCE(SUM(amount),0) AS paid FROM PAYMENTS WHERE status='completed'`);
    const [[custs]] = await pool.query(`SELECT COUNT(*) AS n FROM CUSTOMERS`);
    const [[rets]]  = await pool.query(`SELECT COUNT(*) AS n FROM RETURNS`);
    const [[pend]]  = await pool.query(`SELECT COUNT(*) AS n FROM ORDERS WHERE status IN ('processing','pending')`);
    const aov = rev.total_orders > 0 ? (rev.total_revenue / rev.total_orders).toFixed(2) : '0.00';
    res.json({
      total_revenue:   parseFloat(rev.total_revenue).toFixed(2),
      total_orders:    rev.total_orders,
      paid_revenue:    parseFloat(paid.paid).toFixed(2),
      total_customers: custs.n,
      total_returns:   rets.n,
      pending_orders:  pend.n,
      avg_order_value: aov,
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
}

async function getRevenueByCategory(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT cat.name AS category,
             COALESCE(SUM(oi.unit_price * oi.quantity), 0) AS revenue
      FROM CATEGORIES cat
      LEFT JOIN PRODUCTS p     ON p.category_id  = cat.category_id
      LEFT JOIN ORDER_ITEMS oi ON oi.product_id  = p.product_id
      GROUP BY cat.category_id, cat.name
      ORDER BY revenue DESC`);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
}

async function getRevenueByRegion(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT c.region,
             COUNT(o.order_id)                 AS orders,
             ROUND(AVG(o.total_amount),2)       AS avg_value,
             COALESCE(SUM(o.total_amount), 0)   AS total_revenue
      FROM CUSTOMERS c
      LEFT JOIN ORDERS o ON o.customer_id = c.customer_id
      GROUP BY c.region
      ORDER BY total_revenue DESC`);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
}

async function getTopProducts(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT p.product_id, p.name, p.price,
             cat.name AS category,
             COALESCE(SUM(oi.quantity), 0)                 AS units_sold,
             COALESCE(SUM(oi.unit_price * oi.quantity), 0) AS revenue
      FROM PRODUCTS p
      LEFT JOIN CATEGORIES cat  ON cat.category_id = p.category_id
      LEFT JOIN ORDER_ITEMS oi  ON oi.product_id   = p.product_id
      GROUP BY p.product_id, p.name, p.price, cat.name
      ORDER BY revenue DESC
      LIMIT 10`);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
}

async function getRecentOrders(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT o.order_id, c.name AS customer, o.total_amount,
             o.status, o.order_date,
             pay.method AS payment_method,
             sh.carrier, sh.status AS shipment_status
      FROM ORDERS o
      JOIN  CUSTOMERS c        ON c.customer_id  = o.customer_id
      LEFT JOIN PAYMENTS pay   ON pay.order_id   = o.order_id
      LEFT JOIN SHIPMENTS sh   ON sh.order_id    = o.order_id
      ORDER BY o.order_date DESC
      LIMIT 20`);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
}

module.exports = { getKPIs, getRevenueByCategory, getRevenueByRegion, getTopProducts, getRecentOrders };
