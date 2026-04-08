const Anthropic = require('@anthropic-ai/sdk');
const { pool }  = require('../config/db');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

async function getLiveSchema() {
  const [tables] = await pool.query('SHOW TABLES');
  const names    = tables.map(t => Object.values(t)[0]);
  const parts    = [];
  for (const t of names) {
    const [cols] = await pool.query(`DESCRIBE ${t}`);
    const colStr = cols.map(c => `  ${c.Field} ${c.Type}${c.Key==='PRI'?' PK':''}${c.Key==='MUL'?' FK':''}`).join(',\n');
    parts.push(`${t}(\n${colStr}\n)`);
  }
  return parts.join('\n\n');
}

async function runSQL(sql) {
  const clean = sql.trim().replace(/;+$/, '');
  if (!/^(SELECT|SHOW|DESCRIBE)/i.test(clean.trimStart()))
    throw new Error('Only SELECT queries are permitted for safety.');
  const [rows] = await pool.query(clean);
  return rows;
}

async function aiQuery(req, res) {
  try {
    const { question, history = [] } = req.body;
    if (!question?.trim()) return res.status(400).json({ error: 'Question is required.' });

    const schema = await getLiveSchema();

    const system = `You are an expert MySQL analyst for an e-commerce analytics platform called QueryAI.

LIVE DATABASE SCHEMA:
${schema}

When the user asks a question:
1. Write an efficient, valid MySQL SELECT query
2. Give a short explanation of what the query does
3. Provide 2-3 sentences of actionable business insight
4. Suggest one follow-up question

Respond ONLY in these XML tags — no text outside:
<sql>the MySQL SELECT query</sql>
<explanation>one sentence what query does</explanation>
<insight>2-3 sentence business insight</insight>
<followup>one follow-up question</followup>

Rules:
- SELECT only — never INSERT, UPDATE, DELETE, DROP, ALTER
- Use COALESCE for nullables
- Use proper JOINs
- Always LIMIT to 100 rows max`;

    const messages = [
      ...history.slice(-8).map(h => ({ role: h.role, content: typeof h.content === 'string' ? h.content.substring(0, 500) : h.content })),
      { role: 'user', content: question },
    ];

    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      system,
      messages,
    });

    const text = response.content.map(b => b.text || '').join('');
    const get  = tag => { const m = text.match(new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`)); return m ? m[1].trim() : null; };

    const sql         = get('sql');
    const explanation = get('explanation');
    const insight     = get('insight');
    const followup    = get('followup');

    let rows = [], sqlError = null;
    if (sql) {
      try { rows = await runSQL(sql); }
      catch (err) { sqlError = err.message; }
    }

    res.json({ sql, explanation, insight, followup, rows, sqlError });
  } catch (e) {
    console.error('AI error:', e.message);
    res.status(500).json({ error: e.message });
  }
}

async function getSuggestions(req, res) {
  res.json([
    'Which product has the highest revenue?',
    'Show customers with unpaid orders',
    'Which items are low on stock?',
    'Average order value by region',
    'Show top reviewed products',
    'Payment method breakdown',
    'Which products have never been ordered?',
    'Show me all pending shipments',
    'Top 3 customers by total spend',
    'What is the return rate?',
  ]);
}

module.exports = { aiQuery, getSuggestions };
