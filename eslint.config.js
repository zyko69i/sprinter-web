import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import prettier from "eslint-config-prettier";

export default tseslint.config(
  {
    ignores: [".output/**", "dist/**", "node_modules/**", "src/routeTree.gen.ts"],
  },
  {
    ...js.configs.recommended,
    files: ["scripts/**/*.{js,mjs,cjs}", "eslint.config.js"],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
  },
  ...tseslint.configs.recommended.map((entry) => ({
    ...entry,
    files: ["**/*.{ts,tsx}"],
  })),
  {
    files: ["src/**/*.{ts,tsx}"],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
    },
  },
  prettier,
);
