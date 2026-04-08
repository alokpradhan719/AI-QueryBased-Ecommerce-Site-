const { pool } = require('../config/db');

async function getOrders(req, res) {
  try {
    const { status, limit = 50, offset = 0 } = req.query;
    const params = []; let where = '';
    if (status) { where = 'WHERE o.status = ?'; params.push(status); }

    const [rows] = await pool.query(`
      SELECT o.order_id, o.total_amount, o.status, o.order_date,
             c.name AS customer, c.email, c.region,
             pay.method AS payment_method, pay.status AS payment_status,
             sh.carrier, sh.tracking_number,
             sh.status AS shipment_status, sh.shipped_date,
             (SELECT COUNT(*) FROM ORDER_ITEMS oi WHERE oi.order_id = o.order_id) AS item_count
      FROM ORDERS o
      JOIN CUSTOMERS c        ON c.customer_id = o.customer_id
      LEFT JOIN PAYMENTS pay  ON pay.order_id  = o.order_id
      LEFT JOIN SHIPMENTS sh  ON sh.order_id   = o.order_id
      ${where}
      ORDER BY o.order_date DESC
      LIMIT ? OFFSET ?`, [...params, parseInt(limit), parseInt(offset)]);

    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM ORDERS ${where}`, params);
    res.json({ total, orders: rows });
  } catch (e) { res.status(500).json({ error: e.message }); }
}

async function getOrderStats(req, res) {
  try {
    const [byStatus]  = await pool.query(`SELECT status, COUNT(*) AS count, COALESCE(SUM(total_amount),0) AS revenue FROM ORDERS GROUP BY status`);
    const [payments]  = await pool.query(`SELECT method, COUNT(*) AS count, COALESCE(SUM(amount),0) AS total FROM PAYMENTS WHERE status='completed' GROUP BY method`);
    const [byDay]     = await pool.query(`SELECT DATE(order_date) AS day, COUNT(*) AS orders, SUM(total_amount) AS revenue FROM ORDERS GROUP BY DATE(order_date) ORDER BY day DESC LIMIT 30`);
    res.json({ byStatus, payments, byDay });
  } catch (e) { res.status(500).json({ error: e.message }); }
}

module.exports = { getOrders, getOrderStats };
