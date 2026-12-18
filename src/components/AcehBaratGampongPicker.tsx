import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { ALL_GAMPONG_ACEH_BARAT, type GampongOption } from '../data/acehBaratData.ts';

interface AcehBaratGampongPickerProps {
  idPrefix: string;
  value: string;
  onChange: (value: string) => void;
  label?: string;
  required?: boolean;
}

export function AcehBaratGampongPicker({
  idPrefix,
  value,
  onChange,
  label = 'Asal gampong',
  required = true,
}: AcehBaratGampongPickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results = terms.length ? ALL_GAMPONG_ACEH_BARAT
    .filter((item) => terms.every((term) => item.searchText.includes(term))).slice(0, 12) : [];
  const id = `${idPrefix}-gampong`;
  const listId = `${id}-hasil`;
  const expanded = open && terms.length > 0;

  useEffect(() => {
    input.current?.setCustomValidity(!value && query.trim() ? 'Pilih gampong dari hasil pencarian.' : '');
  }, [value, query]);

  function select(option: GampongOption) {
    onChange(option.formattedValue);
    setQuery('');
    setOpen(false);
    setActiveIndex(-1);
  }

  return (
    <div className="relative space-y-1.5">
      <label htmlFor={id} className="block type-label text-stone-700">{label}</label>
      <div className="relative">
        <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
        <input
          ref={input}
          id={id}
          role="combobox"
          aria-expanded={expanded}
          aria-controls={expanded ? listId : undefined}
          aria-activedescendant={expanded && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
          aria-autocomplete="list"
          required={required}
          value={value || query}
          placeholder="Ketik nama gampong atau kecamatan"
          autoComplete="off"
          onChange={(event) => {
            setQuery(event.target.value);
            onChange('');
            setOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false);
            if (!results.length) return;
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              setOpen(true);
              setActiveIndex((index) => event.key === 'ArrowDown'
                ? Math.min(index + 1, results.length - 1) : Math.max(index - 1, 0));
            }
            if (event.key === 'Enter' && expanded) {
              event.preventDefault();
              select(results[Math.max(activeIndex, 0)]);
            }
          }}
          className="w-full rounded-lg border border-stone-300 bg-white py-2.5 pl-9 pr-3 text-sm text-stone-900"
        />
      </div>
      {expanded && (
        <div id={listId} role="listbox" className="absolute z-30 max-h-56 w-full overflow-auto rounded-lg border border-stone-200 bg-white shadow-sm">
          {results.length === 0 && <p className="p-3 text-sm text-stone-600">Gampong tidak ditemukan. Coba nama atau ejaan lain.</p>}
          {results.map((option, index) => (
            <button key={option.id} id={`${listId}-${index}`} type="button" tabIndex={-1} role="option"
              aria-selected={index === activeIndex} onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(option)}
              className={`block w-full px-3 py-2.5 text-left text-sm hover:bg-stone-100 ${index === activeIndex ? 'bg-stone-100' : ''}`}>
              {option.labelGampong} <span className="text-stone-600">· {option.kecamatan}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
