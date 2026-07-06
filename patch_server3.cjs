const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Update default password
code = code.replace(
  /email: "admin@ensetcorp\.my",\s*password: "password123",\s*role: "Admin",\s*name: "System Admin"/g,
  'email: "admin@ensetcorp.my",\n      password: "admin123",\n      role: "Admin",\n      name: "System Admin"'
);

// Filter out admin@ensetcorp.my from GET /api/users
code = code.replace(
  "app.get('/api/users', (req, res) => {\\n  const dbData = readDB();\\n  const safeUsers = dbData.users.map(u => ({ ...u }));\\n  res.json(safeUsers);\\n});",
  "app.get('/api/users', (req, res) => {\\n  const dbData = readDB();\\n  const safeUsers = dbData.users.filter(u => u.email !== 'admin@ensetcorp.my').map(u => ({ ...u }));\\n  res.json(safeUsers);\\n});"
);

fs.writeFileSync('server.ts', code);
