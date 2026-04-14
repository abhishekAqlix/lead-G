const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const randomDelay = (min = 1000, max = 3000) => {
  const delay = Math.floor(Math.random() * (max - min + 1)) + min;
  return sleep(delay);
};

module.exports = { sleep, randomDelay };
