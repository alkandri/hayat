/**
 * Lightweight, safe markdown formatter for AI Copilot chat messages and guidance widgets.
 * Converts markdown asterisks (**bold**, *italic*), lists, headings, links, inline code, and line breaks to safe HTML.
 */
export function formatMarkdown(text) {
  if (!text) return '';
  let str = String(text);

  // 1. Escape basic HTML entities (including quotes) to prevent XSS and attribute breakout
  str = str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  // 2. Multi-line code blocks: ```code```
  str = str.replace(/```([\s\S]*?)```/g, '<pre style="background: rgba(0,0,0,0.3); padding: 0.6rem 0.8rem; border-radius: 8px; font-family: var(--font-mono, monospace); font-size: 0.82rem; overflow-x: auto; margin: 0.5rem 0; border: 1px solid rgba(255,255,255,0.08);"><code>$1</code></pre>');

  // 3. Inline code: `code`
  str = str.replace(/`([^`]+)`/g, '<code style="background: rgba(0,0,0,0.25); padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono, monospace); font-size: 0.85em; color: var(--accent-blue, #60a5fa);">$1</code>');

  // 4. Markdown links: [label](url) — strictly allow relative paths, http(s), or mailto URLs
  str = str.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label, rawUrl) => {
    const cleanUrl = String(rawUrl || '').trim();
    const isSafeInternal = /^\/(?!\/)(?!.*(?:&quot;|&#39;|&lt;|&gt;))[A-Za-z0-9_\-./?#=&;%]*$/.test(cleanUrl);
    const isSafeExternal = /^(https?:\/\/|mailto:)(?!.*(?:&quot;|&#39;|&lt;|&gt;))[^\s"'<>]+$/i.test(cleanUrl);
    if (!isSafeInternal && !isSafeExternal) {
      return label;
    }
    const relAttr = isSafeExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${cleanUrl}"${relAttr} style="color: var(--accent-blue, #60a5fa); text-decoration: underline; font-weight: 600;">${label}</a>`;
  });

  // 5. Bold italic: ***text***
  str = str.replace(/\*\*\*([\s\S]+?)\*\*\*/g, '<strong style="font-weight: 700; color: inherit;"><em>$1</em></strong>');

  // 6. Bold: **text** or __text__ (handles multiline, numbers, punctuation, Arabic characters)
  str = str.replace(/\*\*([\s\S]+?)\*\*/g, '<strong style="font-weight: 700; color: inherit;">$1</strong>');
  str = str.replace(/__([\s\S]+?)__/g, '<strong style="font-weight: 700; color: inherit;">$1</strong>');

  // 7. Italic: *text* or _text_ (excluding already matched bold or bullets)
  str = str.replace(/(?<!\*)\*([^\*\n]+?)\*(?!\*)/g, '<em>$1</em>');
  str = str.replace(/(?<!_)_([^_\n]+?)_(?!_)/g, '<em>$1</em>');

  // 8. Headings: ####, ###, ##, #
  str = str.replace(/^#### (.*$)/gim, '<h4 style="font-size: 0.95rem; font-weight: 700; margin: 0.5rem 0; color: var(--accent-blue, #60a5fa);">$1</h4>');
  str = str.replace(/^### (.*$)/gim, '<h3 style="font-size: 1.05rem; font-weight: 700; margin: 0.5rem 0; color: var(--accent-blue, #60a5fa);">$1</h3>');
  str = str.replace(/^## (.*$)/gim, '<h2 style="font-size: 1.15rem; font-weight: 700; margin: 0.5rem 0; color: var(--accent-blue, #60a5fa);">$1</h2>');
  str = str.replace(/^# (.*$)/gim, '<h1 style="font-size: 1.3rem; font-weight: 700; margin: 0.5rem 0; color: var(--accent-blue, #60a5fa);">$1</h1>');

  // 9. Bullet lists: lines starting with * or - or • (hyphen escaped to avoid U+002A..U+2022 character range)
  str = str.replace(/(?:^|\n)[*\-•] (.*)/g, '<div style="display: flex; gap: 6px; margin: 4px 0;"><span style="color: var(--accent-blue, #3b82f6); font-weight: bold;">•</span><span>$1</span></div>');

  // 10. Numbered lists: lines starting with 1. 2. etc.
  str = str.replace(/(?:^|\n)(\d+)\. (.*)/g, '<div style="display: flex; gap: 6px; margin: 4px 0;"><span style="color: var(--accent-blue, #3b82f6); font-weight: bold;">$1.</span><span>$2</span></div>');

  // 11. Line breaks
  str = str.replace(/\n/g, '<br/>');

  return str;
}

