require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const connectDB = require('./config/database');
const logger = require('./utils/logger');
const { globalRateLimiter } = require('./middleware/rateLimiter');

const jobRoutes = require('./routes/jobs');
const companyRoutes = require('./routes/companies');
const refreshRoutes = require('./routes/refresh');

const app = express();

connectDB();

app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(globalRateLimiter);

app.use('/api/jobs', jobRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/refresh', refreshRoutes);

app.get('/health', (req, res) =>
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date() })
);

// 404
app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// Global error handler
app.use((err, req, res, next) => {
  logger.error(err.message, { stack: err.stack, url: req.url, method: req.method });
  res.status(err.status || 500).json({
    error:
      process.env.NODE_ENV === 'production' ? 'Internal Server Error' : err.message,
  });
});

const PORT = parseInt(process.env.PORT) || 5000;
const server = app.listen(PORT, () => logger.info(`Server running on port ${PORT}`));

process.on('SIGTERM', () => {
  logger.info('SIGTERM — shutting down gracefully');
  server.close(() => process.exit(0));
});

module.exports = app;
