sed -i "/app.get('\/api\/users', (req, res) => {/i \
app.get('/api/settings', (req, res) => {\n  const dbData = readDB();\n  res.json(dbData.settings || {});\n});\n\napp.post('/api/settings/logo', (req, res) => {\n  const { logo } = req.body;\n  const dbData = readDB();\n  dbData.settings = { ...dbData.settings, logo };\n  writeDB(dbData);\n  res.json({ success: true, logo });\n});\n" server.ts
