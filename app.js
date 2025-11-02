const express = require('express');
const app = express();
const port = 3000;

// Use an env var to identify the version
const appVersion = process.env.APP_VERSION || 'BLUE';

app.get('/', (req, res) => {
  res.send(`
    <html style="background-color: ${appVersion.toLowerCase() === 'green' ? '#c8e6c9' : '#bbdefb'}; font-family: sans-serif;">
      <body style="display: flex; justify-content: center; align-items: center; height: 100vh;">
        <h1 style="font-size: 5rem; color: #333;">
          Hello! You are on the ${appVersion.toUpperCase()} environment.
        </h1>
      </body>
    </html>
  `);
});

app.listen(port, () => {
  console.log(`App listening on port ${port} as ${appVersion}`);
});