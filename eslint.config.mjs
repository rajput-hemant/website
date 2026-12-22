import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import tseslint from "typescript-eslint";

/** The shape of React imports this codebase uses (see the rule below). */
const REACT_IMPORT = {
  selector:
    "ImportDeclaration[source.value='react']:not(:has(ImportNamespaceSpecifier[local.name='React']))",
  message:
    'Import React with `import * as React from "react";` and reference it as React.X (React.useState, React.ReactNode, …) instead of named or default imports.',
};

/** No `as const`: annotate the type, or use `satisfies`. */
const AS_CONST = {
  selector: "TSAsExpression > TSTypeReference[typeName.name='const']",
  message:
    "No `as const`: give the value a type annotation (a readonly tuple or literal type), or check it with `satisfies`.",
};

/**
 * Folders whose files may not be edited, so the assertion rules below exempt
 * them: the vendored UI primitives, and Minimal, which stays as it is.
 * Generated cn-tables are ignored below.
 */
const UNEDITABLE = [
  "components/ui/**",
  "flavors/*/components/ui/**",
  "flavors/minimal/**",
  "app/f/minimal/**",
];

const config = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  prettier,
  // Type-aware rules, scoped to TypeScript so the .mjs configs stay untyped.
  ...tseslint.configs.recommendedTypeChecked.map((c) => ({
    ...c,
    files: ["**/*.{ts,tsx,mts,cts}"],
  })),
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // eslint-plugin-react's version auto-detection calls an API removed in ESLint 10.
    settings: { react: { version: "19.3" } },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      // Superseded by the no-restricted-syntax rule below: this codebase
      // always imports React as `import * as React from "react"`, even in
      // files that only reference React's types (e.g. `React.ReactNode`),
      // which this rule would otherwise force into `import type * as React`.
      "@typescript-eslint/consistent-type-imports": "off",
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],
      // Under verbatimModuleSyntax, `import { type X }` still loads the
      // module at runtime (it pulled zod into client bundles); only
      // `import type { X }` is erased.
      "@typescript-eslint/no-import-type-side-effects": "error",
      "no-restricted-syntax": ["error", REACT_IMPORT, AS_CONST],
    },
  },
  {
    // No type assertions and no non-null assertions: narrow with types,
    // `satisfies` and type guards instead.
    files: ["**/*.{ts,tsx,mts,cts}"],
    ignores: UNEDITABLE,
    rules: {
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-assertions": [
        "error",
        { assertionStyle: "never" },
      ],
    },
  },
  {
    // Files that may not be edited: no `as const` rule there.
    files: UNEDITABLE,
    rules: {
      "no-restricted-syntax": ["error", REACT_IMPORT],
    },
  },
  {
    // Satori draws these cards to a PNG: no browser loads the <img>, so there
    // is nothing for next/image to optimize. Next exempts its own
    // opengraph-image routes from this rule for the same reason.
    files: ["components/og/**/*.tsx"],
    rules: { "@next/next/no-img-element": "off" },
  },
  {
    // No suppressions outside Minimal: a rule that misfires is fixed in the
    // code or scoped in this file, never silenced inline. ESLint ignores
    // inline directives here, so the problem they hide still fails the
    // lint, and TypeScript's ignore, expect-error and nocheck comments are
    // banned. lib/__tests__/no-suppressions.test.ts backs this up for any
    // directive that would only warn. Minimal keeps its own for now.
    files: ["**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
    ignores: ["flavors/minimal/**", "app/f/minimal/**"],
    linterOptions: {
      noInlineConfig: true,
    },
    rules: {
      "@typescript-eslint/ban-ts-comment": [
        "error",
        {
          "ts-check": false,
          "ts-expect-error": true,
          "ts-ignore": true,
          "ts-nocheck": true,
        },
      ],
    },
  },
  {
    ignores: [
      ".next/**",
      "out/**",
      "node_modules/**",
      "playwright-report/**",
      "test-results/**",
      "sanity.types.ts",
      "flavors/*/lib/cn-tables.ts",
      "next-env.d.ts",
    ],
  },
];

export default config;
