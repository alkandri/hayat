import eslintConfigNext from "eslint-config-next";

const config = [
  ...eslintConfigNext,
  {
    linterOptions: {
      reportUnusedDisableDirectives: "off"
    }
  },
  {
    files: ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"],
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/incompatible-library": "off"
    }
  },
  {
    ignores: ["coverage/**", "public/**", "dist/**", ".next/**", "node_modules/**", "scratch/**", "data/**"]
  }
];

export default config;
