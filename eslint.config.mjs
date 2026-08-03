import eslintConfigNext from "eslint-config-next";

const config = [
  ...eslintConfigNext,
  {
    ignores: ["coverage/**", "public/**"]
  }
];

export default config;
