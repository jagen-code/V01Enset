const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const restoreEndpoint = `
app.post('/api/restore', (req, res) => {
  try {
    const backupData = req.body;
    if (!backupData || !backupData.assets) {
      return res.status(400).json({ error: 'Invalid backup file format' });
    }
    
    // Convert the format if necessary, though it matches DB interface mostly
    db.assets = backupData.assets || [];
    db.users = backupData.users || db.users; // fall back to current users if none
    if (backupData.categories) {
      db.categories = backupData.categories;
    }
    if (backupData.notifications) {
      db.notificationsLog = backupData.notifications;
    }
    
    saveDB();
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to restore database' });
  }
});
`;

code = code.replace("app.get('/api/assets', (req, res) => {", restoreEndpoint + "\napp.get('/api/assets', (req, res) => {");
fs.writeFileSync('server.ts', code);
