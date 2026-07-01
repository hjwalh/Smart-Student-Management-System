const bcrypt = require('bcryptjs');
const hash = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm';
(async () => {
  for (const p of ['password', 'Admin123!', 'admin123', '123456', 'secret', 'Password1!', 'password123']) {
    const ok = await bcrypt.compare(p, hash);
    console.log(p, ok);
  }
})();
