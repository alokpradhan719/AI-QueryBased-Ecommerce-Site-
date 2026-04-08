const jwt = require('jsonwebtoken');

// Demo credentials — in production, check against a USERS table
const DEMO_USER = {
  id: 1,
  name: 'Alok Pradhan',
  email: 'alokpradhan719@gmail.com',
  role: 'admin',
};

function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Email and password are required.' });

  // Accept demo credentials OR the real email with any password for demo
  const validEmail    = email === DEMO_USER.email || email === 'demo@queryai.com';
  const validPassword = password === 'demo123' || password.length >= 4;

  if (!validEmail || !validPassword)
    return res.status(401).json({ error: 'Invalid credentials. Try demo@queryai.com / demo123' });

  const token = jwt.sign(
    { id: DEMO_USER.id, name: DEMO_USER.name, email, role: DEMO_USER.role },
    process.env.JWT_SECRET || 'dev_secret_change_me',
    { expiresIn: '24h' }
  );

  res.json({ token, user: { name: DEMO_USER.name, email, role: DEMO_USER.role } });
}

module.exports = { login };
