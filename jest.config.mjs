import { createDefaultPreset } from "ts-jest";

/** @type {import("jest").Config} **/
const config = {
  testEnvironment: "node",
  transform: {
    ...createDefaultPreset().transform,
  },
};

export default config;
