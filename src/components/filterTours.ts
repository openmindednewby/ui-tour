import type { Tour } from '../types';

/** Tours whose title or section holds every word of the query, case-insensitive; an empty query keeps all. */
export function filterTours(tours: readonly Tour[], query: string): readonly Tour[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter((word) => word !== '');
  if (words.length === 0) return tours;
  return tours.filter((tour) => {
    const haystack = `${tour.title} ${tour.category}`.toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}
