import { Fragment } from 'react';

/* Минимальный markdown для рецензий: абзацы, **жирный**, *курсив*,
   `код`, ссылки, списки, цитаты. Собираем React-элементы, а не HTML-строку —
   поэтому вставить скрипт через рецензию невозможно. */

const INLINE = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;

function safeHref(url) {
  return /^(https?:\/\/|mailto:)/i.test(url) ? url : null;
}

function renderInline(text, keyPrefix) {
  const parts = text.split(INLINE).filter((p) => p !== '');
  return parts.map((part, i) => {
    const key = `${keyPrefix}-${i}`;

    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={key}>{part.slice(1, -1)}</code>;
    }

    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const href = safeHref(link[2]);
      if (!href) return <Fragment key={key}>{link[1]}</Fragment>;
      return (
        <a key={key} href={href} target="_blank" rel="noopener noreferrer nofollow">
          {link[1]}
        </a>
      );
    }

    return <Fragment key={key}>{part}</Fragment>;
  });
}

export function Markdown({ text, className = '' }) {
  if (!text) return null;

  const blocks = text.replace(/\r\n/g, '\n').split(/\n{2,}/);
  const out = [];

  blocks.forEach((block, bi) => {
    const lines = block.split('\n').filter((l) => l.trim() !== '');
    if (lines.length === 0) return;

    // Список: все строки начинаются с «- » или «• ».
    if (lines.every((l) => /^\s*[-•*]\s+/.test(l))) {
      out.push(
        <ul key={`ul-${bi}`} style={{ margin: '0 0 12px', paddingLeft: 20, lineHeight: 1.65 }}>
          {lines.map((l, li) => (
            <li key={li}>{renderInline(l.replace(/^\s*[-•*]\s+/, ''), `li-${bi}-${li}`)}</li>
          ))}
        </ul>
      );
      return;
    }

    // Цитата.
    if (lines.every((l) => /^\s*>\s?/.test(l))) {
      out.push(
        <blockquote
          key={`bq-${bi}`}
          style={{
            margin: '0 0 12px',
            paddingLeft: 14,
            borderLeft: '2px solid var(--line-strong)',
            color: 'var(--text-dim)',
          }}
        >
          {renderInline(lines.map((l) => l.replace(/^\s*>\s?/, '')).join(' '), `bq-${bi}`)}
        </blockquote>
      );
      return;
    }

    out.push(
      <p key={`p-${bi}`} style={{ margin: '0 0 12px', lineHeight: 1.65 }}>
        {lines.map((line, li) => (
          <Fragment key={li}>
            {li > 0 && <br />}
            {renderInline(line, `p-${bi}-${li}`)}
          </Fragment>
        ))}
      </p>
    );
  });

  return <div className={className}>{out}</div>;
}
