/**
 * vendor.d.ts — ambient type declarations for third-party packages.
 *
 * lightweight-charts:
 *   The package ships types at dist/typings.d.ts.  We patched its
 *   package.json to include a "types" field (in addition to "typings") so
 *   TypeScript's moduleResolution:"bundler" discovers them automatically.
 *   No ambient override needed here.
 *
 * Add new shims below only for packages that ship NO types at all.
 */
export {};   // keep this file a module (prevents global-scope pollution)
