// Shared ESLint flat config. Rules here are the machine-enforced half of CLAUDE.md.
import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import tseslint from "typescript-eslint";

const nodeGlobals = {
  process: "readonly",
  console: "readonly",
  URL: "readonly",
  setTimeout: "readonly",
  clearTimeout: "readonly",
  fetch: "readonly",
  Response: "readonly",
  Request: "readonly",
  AbortController: "readonly",
  AbortSignal: "readonly",
  TextEncoder: "readonly",
  crypto: "readonly",
};

const browserGlobals = {
  window: "readonly",
  document: "readonly",
  localStorage: "readonly",
  matchMedia: "readonly",
  HTMLElement: "readonly",
};

export const base = [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...nodeGlobals, ...browserGlobals } },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "max-lines": ["error", { max: 400, skipBlankLines: false, skipComments: false }],
      "max-depth": ["error", 3],
      "max-lines-per-function": ["warn", { max: 50, skipBlankLines: true, skipComments: true }],
      complexity: ["warn", 15],
      eqeqeq: ["error", "always"],
      "no-var": "error",
      "prefer-const": "error",
      "no-debugger": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector: "MemberExpression[object.name='process'][property.name='env']",
          message: "Read environment only in apps/backend/src/lib/config.ts.",
        },
        {
          selector: "Property[key.name='deletedAt'][value.type='Literal'][value.value=null]",
          message: "Use a named soft-delete filter (see apps/backend/CLAUDE.md), never a literal deletedAt: null.",
        },
      ],
    },
  },
  {
    files: ["apps/backend/src/lib/config.ts", "**/scripts/**", "**/*.config.{js,ts,mjs}", "apps/backend/tests/**"],
    rules: { "no-restricted-syntax": "off" },
  },
  {
    files: ["apps/backend/src/routes/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "MemberExpression[property.name='$transaction']",
          message: "Routes parse, gate and answer. Transactions live in services under src/lib/<domain>/.",
        },
        {
          selector: "MemberExpression[object.name='process'][property.name='env']",
          message: "Read environment only in apps/backend/src/lib/config.ts.",
        },
      ],
    },
  },
  {
    files: ["apps/web/src/pages/**", "apps/web/src/features/**", "apps/web/src/design/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/api/client", "**/api/client.ts"],
              message: "Pages, features and the design kit get data only through src/hooks/.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/web/src/design/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/api/**", "**/hooks/**", "**/features/**", "**/pages/**"],
              message: "The design kit is domain-free: no data, hooks, features or pages.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["**/*.test.ts", "**/*.test.tsx"],
    rules: { "max-lines-per-function": "off" },
  },
  prettier,
];
