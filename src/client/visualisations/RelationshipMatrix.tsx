import { useMemo, useState } from 'react';
import type { VisualPerson, VisualisationSnapshot } from '../../shared/visualisation-contracts';
import { visibleBusinessLinks } from './arrangements';
import { places, type ViewProps } from './workspace';

import './analytical-scenes.css';

const meanings = {
  family: 'Direct family links',
  skills: 'Shared skills',
  places: 'Shared recorded places',
  businesses: 'Shared visible businesses',
};
type Meaning = keyof typeof meanings;
const symbols = { shared: '●', none: '–', unknown: '?', self: '◆' };
type Cell = { state: keyof typeof symbols; text: string; count?: number };
const groupSize = 8;

function matrixIndex(data: VisualisationSnapshot) {
  const family = new Map<string, string[]>();
  const names = new Map(data.people.map((p) => [p.id, p.displayName]));
  function addFamily(a: string, b: string, label: string) {
    const key = JSON.stringify([a, b].sort());
    if (!family.has(key)) family.set(key, []);
    family.get(key)!.push(label);
  }
  for (const relationship of data.relationships) {
    const { fromId, toId, status, type } = relationship;
    const label =
      type === 'parent'
        ? names.get(fromId) + ' is a recorded parent of ' + names.get(toId)
        : names.get(fromId) + ' and ' + names.get(toId) + ' have a ' + status + ' spouse link';
    addFamily(fromId, toId, label);
  }
  const businesses = new Map<string, Map<string, string>>();
  for (const { personId, business } of visibleBusinessLinks(data)) {
    if (!businesses.has(personId)) businesses.set(personId, new Map());
    businesses.get(personId)!.set(business.id, business.name + ' (' + business.id + ')');
  }
  return (a: VisualPerson, b: VisualPerson, meaning: Meaning): Cell => {
    if (a.id === b.id) return { state: 'self', text: 'Same person on both axes.' };
    if (meaning === 'family') {
      const links = family.get(JSON.stringify([a.id, b.id].sort()));
      return links
        ? { state: 'shared', count: links.length, text: links.join('. ') }
        : { state: 'none', text: 'No direct parent/child or spouse link is recorded between these people.' };
    }
    if (meaning === 'businesses') {
      const shared = [...(businesses.get(a.id) ?? [])].filter(([id]) => businesses.get(b.id)?.has(id));
      return shared.length
        ? {
            state: 'shared',
            count: shared.length,
            text:
              'Shared through management or confirmed association: ' +
              shared.map(([, name]) => name).join(', '),
          }
        : {
            state: 'unknown',
            text: 'No shared visible business. Other associations may be unavailable to this viewer.',
          };
    }
    const skills = meaning === 'skills';
    const left = skills ? (a.skills ?? []) : places(a);
    const right = skills ? (b.skills ?? []) : places(b);
    const shared = [...new Set(left.filter((value) => right.includes(value)))];
    if (shared.length)
      return {
        state: 'shared',
        count: shared.length,
        text: (skills ? 'Shared recorded skills: ' : 'Shared recorded places: ') + shared.join(', '),
      };
    const incomplete = skills ? a.skills === null || b.skills === null : left.length < 3 || right.length < 3;
    if (incomplete)
      return {
        state: 'unknown',
        text: 'Unavailable or unrecorded information prevents a complete comparison.',
      };
    return { state: 'none', text: skills ? 'No shared recorded skills.' : 'No shared recorded places.' };
  };
}

export function RelationshipMatrix({ people, data, selectedId, selectPerson, settings, setting, highlighted }: ViewProps) {
  const cell = useMemo(() => matrixIndex(data), [data]);
  const meaning = (settings.meaning ?? 'family') as Meaning;
  const focus = people.find((p) => p.id === selectedId);
  const others = focus ? people.filter((p) => p.id !== focus.id) : people;
  const perPage = groupSize - Number(Boolean(focus));
  const pages = Math.max(1, Math.ceil(others.length / perPage));
  const page = Math.min(Number(settings.page ?? 0), pages - 1);
  const members = [...(focus ? [focus] : []), ...others.slice(page * perPage, (page + 1) * perPage)];
  const savedOrder = JSON.parse(settings.matrixOrder ?? '[]') as string[];
  const sameSet = members.length === savedOrder.length && members.every((p) => savedOrder.includes(p.id));
  const group = sameSet
    ? [...members].sort((a, b) => savedOrder.indexOf(a.id) - savedOrder.indexOf(b.id))
    : members;
  const [first, second] = JSON.parse(settings.cell ?? '[]') as string[];
  const left = group.find((p) => p.id === first),
    right = group.find((p) => p.id === second);
  const [hover, setHover] = useState<string[]>([]);
  const [currentRow, currentCol] = hover.length ? hover : left && right ? [first, second] : [];
  const explanation = left && right ? cell(left, right, meaning) : undefined;
  function groupSimilar() {
    const remaining = [...members],
      ordered = remaining.splice(0, 1);
    while (remaining.length) {
      const last = ordered[ordered.length - 1];
      const related = (p: VisualPerson) => cell(last, p, meaning).count ?? 0;
      remaining.sort(
        (a, b) =>
          related(b) - related(a) || a.displayName.localeCompare(b.displayName) || a.id.localeCompare(b.id),
      );
      ordered.push(remaining.shift()!);
    }
    setting('matrixOrder', JSON.stringify(ordered.map((p) => p.id)));
  }
  return (
    <section className="matrix-studio" aria-label="People-by-people matrix">
      <div className="analytic-tools">
        <label>
          Cell meaning
          <select value={meaning} onChange={(e) => setting('meaning', e.target.value)}>
            {Object.entries(meanings).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button disabled={group.length < 2} onClick={groupSimilar}>
          Group similar rows
        </button>
        <div className="matrix-pager">
          {group.length} of {people.length.toLocaleString()} people
          {pages > 1 && (
            <>
              <button
                aria-label="Previous group"
                disabled={!page}
                onClick={() => setting('page', String(page - 1))}
              >
                ←
              </button>
              <span>
                Group {page + 1} of {pages}
              </span>
              <button
                aria-label="Next group"
                disabled={page + 1 >= pages}
                onClick={() => setting('page', String(page + 1))}
              >
                →
              </button>
            </>
          )}
        </div>
      </div>
      {!group.length && <p>No eligible people in this selection.</p>}
      {group.length > 0 && (
        <div className="matrix-scroll" onPointerLeave={() => setHover([])}>
          <table className="pair-matrix">
            <caption className="sr-only">{meanings[meaning]} between the same group of people</caption>
            <thead>
              <tr>
                <th scope="col">Person</th>
                {group.map((p) => (
                  <th key={p.id} scope="col" className={currentCol === p.id ? 'crosshair' : ''}
                    data-carried={highlighted?.has(p.id) || undefined}>
                    <span>{p.displayName}</span>
                    <small>{p.id}{highlighted?.has(p.id) && ' · Highlighted'}</small>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {group.map((a) => (
                <tr key={a.id}>
                  <th scope="row" className={currentRow === a.id ? 'crosshair' : ''}
                    data-carried={highlighted?.has(a.id) || undefined}>
                    <button onClick={() => selectPerson(a.id)}>
                      {a.displayName}
                      <small>{a.id}{highlighted?.has(a.id) && ' · Highlighted'}</small>
                    </button>
                  </th>
                  {group.map((b) => {
                    const result = cell(a, b, meaning);
                    return (
                      <td key={b.id}>
                        <button
                          className={
                            'pair-cell ' +
                            result.state +
                            (currentRow === a.id || currentCol === b.id ? ' crosshair' : '')
                          }
                          onPointerEnter={() => setHover([a.id, b.id])}
                          onFocus={() => setHover([a.id, b.id])}
                          onBlur={() => setHover([])}
                          title={result.text}
                          aria-pressed={a.id === first && b.id === second}
                          aria-label={'Inspect connection ' + a.id + ' and ' + b.id}
                          onClick={() => setting('cell', JSON.stringify([a.id, b.id]))}
                        >
                          {result.state === 'none'
                            ? '0'
                            : result.state === 'shared' && meaning !== 'family'
                              ? result.count
                              : symbols[result.state]}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="matrix-bottom">
        {left && right && explanation && (
          <section className="matrix-pin" aria-label="Cell explanation" aria-live="polite">
            <h2>
              {left.displayName} · {right.displayName}
            </h2>
            <p>{explanation.text}</p>
          </section>
        )}
        <p className="matrix-legend">
          {meaning === 'family' ? '● Direct relationship' : 'Number of shared records'}　 0 No recorded
          match　 ? Unavailable　 ◆ Same person
        </p>
      </div>
    </section>
  );
}
