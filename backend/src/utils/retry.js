const logger = require('./logger');

/**
 * Retry an async function with exponential backoff.
 */
const retry = async (fn, options = {}) => {
  const {
    maxRetries = 3,
    delay = 1000,
    backoff = 2,
    name = 'operation',
  } = options;

  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt === maxRetries) break;

      const waitTime = delay * Math.pow(backoff, attempt);
      logger.warn(
        `${name} failed (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${waitTime}ms — ${err.message}`
      );

      await new Promise((resolve) => setTimeout(resolve, waitTime));
    }
  }

  throw lastError;
};

module.exports = retry;
