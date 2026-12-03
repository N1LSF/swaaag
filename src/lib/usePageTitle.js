import { useEffect } from 'react';

const SITE = 'SWAAAG';

/* Заголовок вкладки и description на каждый экран. Поисковики и мессенджеры
   читают их при переходе, поэтому у страниц разный текст, а не один на весь сайт. */
export function usePageTitle(title, description) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : `${SITE} — клуб релизов и оценок музыки`;

    if (description) {
      let tag = document.querySelector('meta[name="description"]');
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('name', 'description');
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', description);
    }
  }, [title, description]);
}
