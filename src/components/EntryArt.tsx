import type { Entry } from '../data/schema';
import { CATEGORY_META } from '../data/categories';

/**
 * Image area of a card. With a licensed photo: the photo plus its credit. Without one: a flat field in
 * the category colour with the category icon, so no card shows a stock or unlicensed picture.
 */
export default function EntryArt({ e, className = '' }: { e: Entry; className?: string }) {
  const meta = CATEGORY_META[e.category];
  if (e.photo) {
    return (
      <div className={`relative overflow-hidden bg-panel ${className}`}>
        <img src={`${import.meta.env.BASE_URL}${e.photo.file}`} alt="" loading="lazy" className="size-full object-cover" />
        <a href={e.photo.sourceUrl} target="_blank" rel="noopener noreferrer" className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-1.5 pt-6 text-[12px] text-white">
          Foto: {e.photo.credit}, {e.photo.licence}
        </a>
      </div>
    );
  }
  return (
    <div className={`relative grid place-items-center overflow-hidden ${className}`} style={{ background: meta.color }} aria-hidden="true">
      <svg viewBox="0 0 24 24" className="absolute -right-6 -bottom-8 size-40 opacity-20" fill="none" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        <path d={meta.icon} />
      </svg>
      <svg viewBox="0 0 24 24" className="size-12" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d={meta.icon} />
      </svg>
    </div>
  );
}
