const { pool } = require('../config/db');

async function getInventory(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT p.product_id, p.name, p.price, p.sku,
             cat.name  AS category,
             sup.name  AS supplier,
             i.stock, i.reorder_level, i.last_updated,
             ROUND(p.price * i.stock, 2) AS stock_value,
             CASE
               WHEN i.stock = 0                    THEN 'out_of_stock'
               WHEN i.stock <= i.reorder_level      THEN 'critical'
               WHEN i.stock <= i.reorder_level * 1.5 THEN 'low'
               ELSE 'ok'
             END AS stock_status
      FROM PRODUCTS p
      LEFT JOIN CATEGORIES cat ON cat.category_id = p.category_id
      LEFT JOIN SUPPLIERS  sup ON sup.supplier_id  = p.supplier_id
      LEFT JOIN INVENTORY  i   ON i.product_id     = p.product_id
      ORDER BY FIELD(stock_status,'out_of_stock','critical','low','ok'), p.name`);

    const summary = {
      total_products: rows.length,
      total_units:    rows.reduce((a, r) => a + (r.stock || 0), 0),
      total_value:    rows.reduce((a, r) => a + parseFloat(r.stock_value || 0), 0).toFixed(2),
      out_of_stock:   rows.filter(r => r.stock_status === 'out_of_stock').length,
      critical:       rows.filter(r => r.stock_status === 'critical').length,
      low:            rows.filter(r => r.stock_status === 'low').length,
    };
    res.json({ summary, products: rows });
  } catch (e) { res.status(500).json({ error: e.message }); }
}

async function getAlerts(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT p.name, i.stock, i.reorder_level,
             (i.reorder_level - i.stock) AS units_needed
      FROM PRODUCTS p JOIN INVENTORY i ON i.product_id = p.product_id
      WHERE i.stock <= i.reorder_level * 1.5
      ORDER BY units_needed DESC`);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
}

module.exports = { getInventory, getAlerts };
