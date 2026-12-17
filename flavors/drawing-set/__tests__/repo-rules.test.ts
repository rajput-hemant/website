import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

/**
 * The repo forbids type assertions (`as`, `as const`, `<T>x`) and non-null
 * `!` outside generated files. The shared ESLint config does not enforce it
 * yet, so this edition checks its own source. `components/ui` is the shared
 * primitive copy, which this edition must not edit; `cn-tables.ts` is
 * generated.
 */
describe("Drawing Set repo rules", () => {
  it("has no type assertions, const assertions or non-null assertions", async () => {
    const eslint = new ESLint({
      cwd: process.cwd(),
      overrideConfigFile: true,
      overrideConfig: [
        {
          files: ["**/*.{ts,tsx}"],
          languageOptions: { parser: tseslint.parser },
          plugins: { "@typescript-eslint": tseslint.plugin },
          rules: {
            "@typescript-eslint/no-non-null-assertion": "error",
            "@typescript-eslint/consistent-type-assertions": [
              "error",
              { assertionStyle: "never" },
            ],
            "no-restricted-syntax": [
              "error",
              {
                selector:
                  "TSAsExpression > TSTypeReference > Identifier[name='const']",
                message: "No `as const`.",
              },
            ],
          },
        },
      ],
      ignorePatterns: [
        "flavors/drawing-set/components/ui/**",
        "flavors/drawing-set/lib/cn-tables.ts",
      ],
    });
    const results = await eslint.lintFiles([
      "flavors/drawing-set/**/*.{ts,tsx}",
      "app/f/drawing-set/**/*.{ts,tsx}",
    ]);
    const problems = results.flatMap((result) =>
      result.messages.map(
        (message) =>
          `${result.filePath.replace(`${process.cwd()}/`, "")}:${message.line} ${message.ruleId ?? ""} ${message.message}`
      )
    );
    expect(problems).toEqual([]);
  }, 120_000);
});
