// controllers/speedTestState.js
let isTestRunning = false;

export const setTestRunning = (val) => {
  isTestRunning = val;
};

export const getTestRunning = () => isTestRunning;
