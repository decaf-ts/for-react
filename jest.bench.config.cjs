/* eslint-disable @typescript-eslint/no-var-requires */
/** Jest config for the opt-in rendering benchmark (SAA-5403 / P1-9b). */
const base = require("./jest.config.cjs");

/** @type {import("@jest/types").Config.InitialOptions} */
module.exports = {
  ...base,
  testRegex: "/bench/.*\\.bench\\.(ts|tsx)$",
  testPathIgnorePatterns: [],
  collectCoverage: false,
};
