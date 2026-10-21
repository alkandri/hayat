import eslintConfigNext from "eslint-config-next";

const config = [
  ...eslintConfigNext.map((entry) => {
    if (entry.plugins && entry.plugins["react-hooks"]) {
      return {
        ...entry,
        rules: {
          ...entry.rules,
          "react-hooks/set-state-in-effect": "off",
          "react-hooks/incompatible-library": "off"
        }
      };
    }
    return entry;
  }),
  {
    linterOptions: {
      reportUnusedDisableDirectives: "off"
    }
  },
  {
    ignores: [
      "coverage/**",
      "public/**",
      "dist/**",
      ".next/**",
      "node_modules/**",
      "scratch/**",
      "test-results/**",
      "test_scripts/**",
      "data/**",
      ".vercel/**"
    ]
  }
];

export default config;
