import { useEffect, useId, useRef, useState } from 'react';
import type { Person } from '../shared/contracts';
import { useResource } from './api';

interface RelativePickerProps {
  actor: string;
  revision: number;
  excludeId: string;
  administrator: boolean;
  search: string;
  selected?: Person;
  onSearch: (value: string) => void;
  onSelect: (person: Person) => void;
  onCreate: () => void;
}

export function RelativePicker(props: RelativePickerProps) {
  const { actor, revision, excludeId, administrator, search, selected, onSearch, onSelect, onCreate } = props;
  const people = useResource<Person[]>(actor, `/people?q=${encodeURIComponent(search)}`, revision);
  const rows = (people.data || []).filter(person => person.id !== excludeId);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const identifier = useId();
  const listId = `${identifier}-matches`;

  useEffect(() => {
    let pointerDown = false;
    const outside = (target: EventTarget | null) => target instanceof Node && !container.current?.contains(target);
    const startPointer = () => { pointerDown = true; };
    const finishPointer = () => { pointerDown = false; };
    const focusMoved = (event: FocusEvent) => {
      if (!pointerDown && outside(event.target)) setOpen(false);
    };
    const clicked = (event: MouseEvent) => {
      pointerDown = false;
      if (outside(event.target)) setOpen(false);
    };
    // Closing on mousedown/blur moves the form before mouseup, swallowing clicks
    // on Save or another field. Close after pointer activation; keyboard focus
    // changes can close immediately because they do not depend on coordinates.
    document.addEventListener('pointerdown', startPointer, true);
    document.addEventListener('pointerup', finishPointer, true);
    document.addEventListener('pointercancel', finishPointer, true);
    document.addEventListener('focusin', focusMoved);
    document.addEventListener('click', clicked);
    return () => {
      document.removeEventListener('pointerdown', startPointer, true);
      document.removeEventListener('pointerup', finishPointer, true);
      document.removeEventListener('pointercancel', finishPointer, true);
      document.removeEventListener('focusin', focusMoved);
      document.removeEventListener('click', clicked);
    };
  }, []);

  useEffect(() => {
    if (open && activeIndex >= 0) list.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  function choose(person: Person) {
    onSelect(person);
    setOpen(false);
    setActiveIndex(-1);
    input.current?.focus();
  }

  return <div ref={container} className="relative-picker">
    <button type="button" className="button secondary relative-create" onClick={onCreate}>
      <span aria-hidden="true">＋</span> Add a new relative
    </button>
    <label htmlFor={identifier}>Find a relative</label>
    <input ref={input} id={identifier} role="combobox" type="text" autoFocus autoComplete="off" maxLength={200}
      aria-autocomplete="list" aria-expanded={open} aria-controls={open ? listId : undefined}
      aria-activedescendant={open && rows[activeIndex] ? `${identifier}-${rows[activeIndex].id}` : undefined}
      aria-describedby={`${identifier}-help`} value={search}
      placeholder="Search name, place or skill…"
      onFocus={() => setOpen(true)}
      onChange={event => { setActiveIndex(-1); setOpen(true); onSearch(event.target.value); }}
      onKeyDown={event => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault(); setOpen(true);
          setActiveIndex(index => rows.length ? event.key === 'ArrowDown' ? Math.min(index + 1, rows.length - 1) : index <= 0 ? rows.length - 1 : index - 1 : -1);
        } else if (event.key === 'Enter' && open) {
          event.preventDefault();
          if (rows[activeIndex]) choose(rows[activeIndex]);
        } else if (event.key === 'Escape' && open) {
          event.preventDefault(); event.stopPropagation(); setOpen(false); setActiveIndex(-1);
        }
      }} />
    <p id={`${identifier}-help`} className="help-text">Choose a matching person explicitly. Names can repeat; each record has its own ID.</p>
    {people.error && <p className="error" role="alert">{people.error}</p>}
    {open && <div className="relative-matches">
      <p className="relative-result-count" role="status">{people.loading ? 'Searching…' : `${rows.length} matching people`}</p>
      {!people.loading && !people.error && rows.length === 0 && <p className="help-text">No matching people. You can add a new relative above.</p>}
      <ul id={listId} ref={list} role="listbox" aria-label="Matching relatives">
        {rows.map((person, index) => <li key={person.id} id={`${identifier}-${person.id}`} role="option"
          aria-selected={activeIndex === index} className={activeIndex === index ? 'active' : ''}
          onMouseDown={event => event.preventDefault()} onClick={() => choose(person)}>
          <strong>{person.displayName}</strong><small>{person.id}{!person.canEdit && !administrator ? ' · administrator required' : ''}</small>
        </li>)}
      </ul>
    </div>}
    {selected && <p className="selected-relative" role="status">Selected: <b>{selected.displayName}</b> · {selected.id}</p>}
  </div>;
}
