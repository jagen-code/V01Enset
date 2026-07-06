const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Update default password
code = code.replace(
  /email:\s*"admin@ensetcorp\.my",\s*password:\s*"password123"/g,
  'email: "admin@ensetcorp.my",\n      password: "admin123"'
);

const usersSecureOld = 'const usersSecure = dbData.users.map(({ email, role, name }) => ({ email, role, name }));';
const usersSecureNew = "const usersSecure = dbData.users.filter(u => u.email !== 'admin@ensetcorp.my').map(({ email, role, name }) => ({ email, role, name }));";
code = code.replace(usersSecureOld, usersSecureNew);

fs.writeFileSync('server.ts', code);
