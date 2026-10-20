import eslintConfigNext from "eslint-config-next";

const config = [
  ...eslintConfigNext,
  {
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/incompatible-library": "off"
    }
  },
  {
    ignores: ["coverage/**", "public/**", "dist/**", ".next/**", "node_modules/**"]
  }
];

export default config;
