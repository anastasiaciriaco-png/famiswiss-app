import { useSearchParams } from 'react-router';
import { CATEGORIES, type Category } from '../data/constants';
import { parseCats } from './filter';

/** Category and search filters, kept in the URL (?k=…&q=…) and shared by the map and the list. */
export function useFilters() {
  const [params, setParams] = useSearchParams();
  const cats = parseCats(params.get('k'), CATEGORIES);
  const q = params.get('q') ?? '';
  const set = (next: { cats?: Category[]; q?: string }) => {
    const p = new URLSearchParams(params);
    const c = next.cats ?? cats;
    const query = next.q ?? q;
    if (c.length) p.set('k', c.join(','));
    else p.delete('k');
    if (query) p.set('q', query);
    else p.delete('q');
    setParams(p, { replace: true });
  };
  return { cats, q, set, search: params.toString() };
}
