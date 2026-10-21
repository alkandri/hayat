import eslintConfigNext from "eslint-config-next";
import reactHooks from "eslint-plugin-react-hooks";

const config = [
  {
    plugins: {
      "react-hooks": reactHooks
    }
  },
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
