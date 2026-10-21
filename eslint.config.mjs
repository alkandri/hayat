import eslintConfigNext from "eslint-config-next";
import reactHooks from "eslint-plugin-react-hooks";

const reactHooksPlugin = reactHooks.default || reactHooks;

const config = [
  ...eslintConfigNext.map((entry) => {
    if (
      (entry.rules && Object.keys(entry.rules).some((r) => r.startsWith("react-hooks/"))) ||
      (entry.plugins && "react-hooks" in entry.plugins)
    ) {
      return {
        ...entry,
        plugins: {
          ...entry.plugins,
          "react-hooks": reactHooksPlugin
        }
      };
    }
    return entry;
  }),
  {
    plugins: {
      "react-hooks": reactHooksPlugin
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
