require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: process.env.npm_package_name || 'unknown',
    port: PORT,
    timestamp: new Date().toISOString()
  });
});

app.get('/', (req, res) => {
  res.json({
    message: 'Service running',
    service: process.env.npm_package_name || 'unknown'
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('Service running on port ' + PORT);
});
