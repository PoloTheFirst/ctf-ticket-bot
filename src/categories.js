import { WEBSITE_ORIGIN } from './website.js';

// This public list is rendered from the same categories the website offers in Creator studio.
export async function websiteCategories() {
  const response = await fetch(WEBSITE_ORIGIN + '/', {
    headers: { Accept: 'text/html' }, redirect: 'manual', signal: AbortSignal.timeout(1700),
    cf: { cacheEverything: true, cacheTtl: 60 },
  });
  if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) {
    throw new Error('Category page unavailable.');
  }
  const categories = new Set();
  let name = '';
  const page = new HTMLRewriter().on('.journal-body ul.inventory > li', {
    element(item) {
      name = '';
      item.onEndTag(() => {
        const category = name.trim();
        if (!category || category.length > 100) throw new Error('Invalid category name.');
        categories.add(category);
        if (categories.size > 25) throw new Error('Too many categories for the menu.');
      });
    },
    text(chunk) { name += chunk.text; },
  }).transform(response);
  await page.body.pipeTo(new WritableStream());
  if (!categories.size) throw new Error('Category list missing.');
  return [...categories];
}
