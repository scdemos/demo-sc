import { getMetadata } from '../../scripts/aem.js';
import { createTag, formatDate } from '../../scripts/shared.js';
import { getEntry, formatTime, toPagePath } from '../../scripts/sc.js';

const FIELDS = [
  ['date', 'Date'],
  ['time', 'Time'],
  ['location', 'Where'],
  ['type', 'Type'],
];

/** Structured Content events reference their house by path: resolve it to a link. */
async function resolveHouse() {
  const path = getMetadata('house');
  if (!path?.startsWith('/')) return null;
  const house = await getEntry(path);
  if (!house) return null;
  const { name, city } = house.data;
  return createTag('a', { href: toPagePath(house.path) }, [name, city].filter(Boolean).join(', '));
}

export default async function init(root = document) {
  // the page loader passes <main>; keep supporting a document for callers that pass one
  const main = root.matches?.('main') ? root : root.querySelector('main');
  const hero = main?.querySelector('.hero');
  if (!hero || main.querySelector('.event-meta')) return;

  const house = getMetadata('location') ? null : await resolveHouse();
  const items = FIELDS.map(([key, label]) => {
    const value = key === 'location' && house ? house : getMetadata(key);
    if (!value) return null;
    let content = key === 'time' ? formatTime(value) : value;
    if (key === 'date') {
      const parsed = new Date(value);
      content = createTag('time', Number.isNaN(parsed.getTime()) ? {} : { datetime: value }, formatDate(value));
    }
    return createTag('div', {}, [createTag('dt', {}, getMetadata(`${key}-label`) || label), createTag('dd', {}, content)]);
  }).filter(Boolean);
  if (!items.length) return;

  hero.after(createTag('dl', { class: 'event-meta' }, items));
}
