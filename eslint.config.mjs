import eslintConfigNext from "eslint-config-next";

const config = [
  ...eslintConfigNext,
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
