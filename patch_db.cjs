const fs = require('fs');
if (fs.existsSync('db.json')) {
  let db = JSON.parse(fs.readFileSync('db.json', 'utf8'));
  const sysAdmin = db.users.find(u => u.email === 'admin@ensetcorp.my');
  if (sysAdmin) {
    sysAdmin.password = 'admin123';
  }
  fs.writeFileSync('db.json', JSON.stringify(db, null, 2));
}
