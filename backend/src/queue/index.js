const logger = require('../utils/logger');
const { sleep } = require('../utils/sleep');

class InMemoryQueue {
  constructor(options = {}) {
    this.concurrency = options.concurrency || 2;
    this.defaultDelay = options.defaultDelay || 2000;
    this.activeWorkers = 0;
    this.queue = [];
    this.handlers = new Map();
    this.stats = { total: 0, completed: 0, failed: 0, pending: 0 };
  }

  process(name, handler) {
    this.handlers.set(name, handler);
    logger.debug(`Queuee handler registered: ${name}`);
  }

  /** Enqueue a job */
  add(name, data, options = {}) {
    const job = {
      id: `${name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      data,
      options: {
        maxRetries: options.maxRetries ?? 3,
        delay: options.delay ?? this.defaultDelay,
        priority: options.priority ?? 0,
      },
      retries: 0,
    };

    this.queue.push(job);
    this.stats.total++;
    this.stats.pending++;

    setImmediate(() => this._processNext());
    return job.id;
  }

  async _processNext() {
    if (this.activeWorkers >= this.concurrency || this.queue.length === 0) return;

    // Higher priority first
    this.queue.sort((a, b) => b.options.priority - a.options.priority);
    const job = this.queue.shift();
    if (!job) return;

    this.activeWorkers++;
    this.stats.pending--;

    const handler = this.handlers.get(job.name);
    if (!handler) {
      logger.error(`No handler for queue job: ${job.name}`);
      this.activeWorkers--;
      this.stats.failed++;
      this._processNext();
      return;
    }

    try {
      if (job.options.delay > 0) await sleep(job.options.delay);
      await handler(job.data);
      this.stats.completed++;
      logger.debug(`Queue job done: ${job.name} (${job.id})`);
    } catch (err) {
      logger.error(`Queue job failed: ${job.name} — ${err.message}`);

      if (job.retries < job.options.maxRetries) {
        job.retries++;
        const backoff = job.options.delay * Math.pow(2, job.retries);
        logger.warn(`Retrying ${job.name} (${job.retries}/${job.options.maxRetries}) in ${backoff}ms`);
        setTimeout(() => {
          this.queue.push(job);
          this.stats.pending++;
          this._processNext();
        }, backoff);
      } else {
        this.stats.failed++;
      }
    } finally {
      this.activeWorkers--;
      this._processNext();
    }
  }

  getStats() {
    return {
      ...this.stats,
      activeWorkers: this.activeWorkers,
      queueLength: this.queue.length,
    };
  }

  clear() {
    this.queue = [];
    this.stats.pending = 0;
  }
}

const enrichmentQueue = new InMemoryQueue({
  concurrency: parseInt(process.env.MAX_CONCURRENT_SCRAPERS) || 2,
  defaultDelay: parseInt(process.env.SCRAPING_DELAY_MS) || 2000,
});

module.exports = { InMemoryQueue, enrichmentQueue };
