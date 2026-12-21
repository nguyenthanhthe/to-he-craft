import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const LABEL_IN_NAME_MESSAGE =
  "WCAG 2.5.3 Label in Name: Avoid combining `aria-label` with visible text children on `<button>`. Use `<LabeledControl visibleLabel={...} srContext={...} />` from `@/components/ui`, or add `aria-hidden=\"true\"` to decorative spans.";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{tsx,jsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "JSXElement[openingElement.name.name='button']:has(JSXOpeningElement[name.name='button'] > JSXAttribute[name.name='aria-label']) > JSXText[value=/\\S/]",
          message: LABEL_IN_NAME_MESSAGE,
        },
        {
          selector:
            "JSXElement[openingElement.name.name='button']:has(JSXOpeningElement[name.name='button'] > JSXAttribute[name.name='aria-label']) > JSXExpressionContainer > :matches(Identifier, MemberExpression, Literal, TemplateLiteral, CallExpression)",
          message: LABEL_IN_NAME_MESSAGE,
        },
        {
          selector:
            "JSXElement[openingElement.name.name='button']:has(JSXOpeningElement[name.name='button'] > JSXAttribute[name.name='aria-label']) > JSXElement[openingElement.name.name=/^(span|p|strong|em|b|i|small|code|kbd|div)$/]:not(:has(JSXAttribute[name.name='aria-hidden']))",
          message: LABEL_IN_NAME_MESSAGE,
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".wrangler/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
