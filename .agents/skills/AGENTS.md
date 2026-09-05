<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# 🛡️ Mandatory Project Coding, Security & Anti-AI Design Rules

Always adhere strictly to the guidelines defined in [CODING_STANDARDS.md](file:///c:/Users/MSI/Desktop/Taskon%20Labs%20company/Tekrams_Store/CODING_STANDARDS.md) and [UI_DESIGN_SYSTEM_ENHANCEMENTS.md](file:///c:/Users/MSI/Desktop/Taskon%20Labs%20company/Tekrams_Store/UI_DESIGN_SYSTEM_ENHANCEMENTS.md):

1. **Clean Code (No Comments)**:
   - Write clean, self-documenting code.
   - Do NOT add explanatory line comments (`//`), block comments (`/* ... */`), or JSX comments (`{/* ... */}`) in any new or updated code.

2. **Security & Vulnerability Auditing**:
   - **Authorization & Ownership**: Always verify user authentication and ownership of resources before performing any DB read/write/delete. Enforce admin role checks (`role === 'admin'`).
   - **Data Leakage Prevention**: Never select or expose sensitive fields (passwords, private tokens, keys, internal metadata) in API responses or props.
   - **Financial Concurrency**: Use atomic operations and lock checks for wallet operations, payouts, and subscriptions to prevent double-spending.
   - **Input Validation & Rate Limiting**: Validate all payloads strictly and apply rate limiting to public endpoints.

3. **STRICTLY BAN the 10 AI Design Clichés (Anti-AI Slop)**:
   - ❌ **No Overused Gradients**: Avoid heavy `bg-gradient-to-r` backgrounds everywhere; use clean solid slate/white themes.
   - ❌ **No Neon Glow Shadows**: Avoid `shadow-purple-500/50` or neon shadows; use subtle neutral borders (`border border-slate-200 dark:border-slate-800`).
   - ❌ **No Emoji Spam Badges**: Avoid 🚀, ⚡, 🎯, ✨ emoji badge spam. Use subtle Lucide icons or clean text.
   - ❌ **No Artificial Em Dashes (`—`)**: Do not artificially inject `—` inside text; use standard natural syntax.
   - ❌ **No Rainbow Color-Coded Overload**: Avoid giving every card a different rainbow color; maintain brand color consistency.
   - ❌ **No Gradient Clip Text**: Avoid `bg-clip-text text-transparent` on headlines; use crisp high-contrast typography.
   - ❌ **No Sparkle Icon Spam (`Sparkles`, `✨`, `✦`)**: Do not spam sparkle icons on buttons or badges.
   - ❌ **No Distracting Arrow Sliding**: Avoid `group-hover:translate-x-1` hover motion spam; use clean subtle background transitions.
   - ❌ **No Neon Hover Glow Physics**: Avoid `hover:shadow-[0_0_25px_...]` neon glows.
   - ❌ **No Unnecessary AI Badges**: Remove useless badge labels like `✦ INTRODUCING VERSION 2.0` and keep UI direct and clean.
