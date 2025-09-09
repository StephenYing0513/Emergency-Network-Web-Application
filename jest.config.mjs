export default {
  testEnvironment: "node",
  transform: {}, // No transformation needed for ESM
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1", // Ensures ES module imports work correctly
    "/^(\.{1,2}\/.*)\.js$/": "$1",
  },
  collectCoverage: true, // Enables test coverage reports
  collectCoverageFrom: ["**/*.js", "!**/node_modules/**", "!**/jest.config.mjs"],
  coverageDirectory: "coverage",
  coverageReporters: ["text", "lcov"],
  testMatch: ["**/test/**/*.js",],
};
