const http = require('http');
const newman = require('newman');
const path = require('path');

const HEALTH_URL = process.env.HEALTH_URL || 'http://127.0.0.1:5000/health';
const COLLECTION = path.join(__dirname, 'postman_collection.json');
const ENV = path.join(__dirname, 'postman_environment.json');

function waitForServer(url, timeout = 60000, interval = 1000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      http.get(url, (res) => {
        if (res.statusCode === 200) return resolve(true);
        if (Date.now() - start > timeout) return reject(new Error('Timed out waiting for server'));
        setTimeout(check, interval);
      }).on('error', () => {
        if (Date.now() - start > timeout) return reject(new Error('Timed out waiting for server'));
        setTimeout(check, interval);
      });
    };
    check();
  });
}

(async () => {
  try {
    console.log('Waiting for backend to become healthy...', HEALTH_URL);
    await waitForServer(HEALTH_URL, 60000);
    console.log('Backend healthy — running Postman collection via Newman');

    newman.run({
      collection: COLLECTION,
      environment: ENV,
      reporters: 'cli',
    }, function (err, summary) {
      if (err) {
        console.error('Newman run failed:', err);
        process.exit(2);
      }
      if (summary.run.failures && summary.run.failures.length > 0) {
        console.error('Some Newman tests failed');
        process.exit(1);
      }
      console.log('Newman run completed successfully');
      process.exit(0);
    });
  } catch (err) {
    console.error('Failed to run Postman collection:', err.message);
    process.exit(1);
  }
})();
