import { baseConfig } from "@nexload-sdk/eslint-config/base.js";
import { doctrineConfig } from "@nexload-sdk/eslint-config/doctrine";

export default [
  ...baseConfig,
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "no-console": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector: "SwitchStatement",
          message:
            "Use ts-pattern match().exhaustive(). See docs/architecture/CODING-STANDARDS.md.",
        },
      ],
    },
  },
  // nexload-way doctrine: file roles, import boundaries, unit size, no default
  // exports and no `switch` in src/. Last, so it wins inside src/.
  ...doctrineConfig,
  {
    // Tests check public surfaces end to end and may reach across layers.
    files: ["**/src/**/*.test.{ts,tsx}"],
    rules: { "nexload/import-boundary": "off" },
  },
];
