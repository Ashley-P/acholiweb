export const readingPages = {
  why: 'Why a global census?',
  history: 'Who are the Acholi?',
  culture: 'Acholi cultural traditions',
  directory: 'Prominent Acholi in 2026',
  about: 'About this demo',
} as const;

export type ReadingPage = keyof typeof readingPages;

export function readingAtLocation(): ReadingPage | undefined {
  const page = new URLSearchParams(location.search).get('read');
  return page && Object.hasOwn(readingPages, page) ? page as ReadingPage : undefined;
}

export function readingHref(page?: ReadingPage): string {
  const url = new URL(location.href);
  if (page) url.searchParams.set('read', page);
  else url.searchParams.delete('read');
  return url.pathname + url.search;
}
