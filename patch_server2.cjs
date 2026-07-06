const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const oldEndpoint = `app.post('/api/restore', (req, res) => {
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
});`;

const newEndpoint = `app.post('/api/restore', (req, res) => {
  try {
    const backupData = req.body;
    if (!backupData || !backupData.assets) {
      return res.status(400).json({ error: 'Invalid backup file format' });
    }
    
    const dbData = readDB();
    
    dbData.assets = backupData.assets || [];
    dbData.users = backupData.users || dbData.users;
    if (backupData.categories) {
      dbData.categories = backupData.categories;
    }
    if (backupData.notifications) {
      dbData.notificationsLog = backupData.notifications;
    }
    
    writeDB(dbData);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to restore database' });
  }
});`;

code = code.replace(oldEndpoint, newEndpoint);
fs.writeFileSync('server.ts', code);
