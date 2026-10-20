import eslintConfigNext from "eslint-config-next";

const config = [
  ...eslintConfigNext,
  {
    ignores: ["coverage/**", "public/**", "dist/**", ".next/**", "node_modules/**"]
  }
];

export default config;
