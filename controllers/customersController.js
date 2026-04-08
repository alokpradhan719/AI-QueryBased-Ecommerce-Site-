const { pool } = require('../config/db');

async function getCustomers(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT c.customer_id, c.name, c.email, c.phone, c.region, c.created_at,
             COUNT(DISTINCT o.order_id)       AS total_orders,
             COALESCE(SUM(o.total_amount), 0) AS total_spent,
             MAX(o.order_date)                AS last_order_date
      FROM CUSTOMERS c
      LEFT JOIN ORDERS o ON o.customer_id = c.customer_id
      GROUP BY c.customer_id
      ORDER BY total_spent DESC`);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
}

async function getCustomerById(req, res) {
  try {
    const [[customer]] = await pool.query(`SELECT * FROM CUSTOMERS WHERE customer_id = ?`, [req.params.id]);
    if (!customer) return res.status(404).json({ error: 'Not found' });

    const [orders]    = await pool.query(`SELECT o.order_id, o.total_amount, o.status, o.order_date, pay.method, sh.carrier, sh.status AS ship_status FROM ORDERS o LEFT JOIN PAYMENTS pay ON pay.order_id=o.order_id LEFT JOIN SHIPMENTS sh ON sh.order_id=o.order_id WHERE o.customer_id=? ORDER BY o.order_date DESC`, [req.params.id]);
    const [addresses] = await pool.query(`SELECT * FROM ADDRESSES WHERE customer_id=?`, [req.params.id]);
    const [reviews]   = await pool.query(`SELECT r.rating, r.title, r.body, r.created_at, p.name AS product FROM REVIEWS r JOIN PRODUCTS p ON p.product_id=r.product_id WHERE r.customer_id=?`, [req.params.id]);
    const [cart]      = await pool.query(`SELECT ci.quantity, p.name, p.price FROM CARTS ca JOIN CART_ITEMS ci ON ci.cart_id=ca.cart_id JOIN PRODUCTS p ON p.product_id=ci.product_id WHERE ca.customer_id=?`, [req.params.id]);

    res.json({ ...customer, orders, addresses, reviews, cart });
  } catch (e) { res.status(500).json({ error: e.message }); }
}

module.exports = { getCustomers, getCustomerById };
