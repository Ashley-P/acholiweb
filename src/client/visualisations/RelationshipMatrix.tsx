import { useMemo } from 'react';
import type { VisualPerson, VisualisationSnapshot } from '../../shared/visualisation-contracts';
import { visibleBusinessLinks } from './arrangements';
import { places, type ViewProps } from './workspace';

const meanings = {
  family: 'Direct family links',
  skills: 'Shared skills',
  places: 'Shared recorded places',
  businesses: 'Shared visible businesses',
};
type Meaning = keyof typeof meanings;
const symbols = { shared: '●', none: '–', unknown: '?', self: '◆' };
type Cell = { state: keyof typeof symbols; text: string };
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
        ? { state: 'shared', text: links.join('. ') }
        : { state: 'none', text: 'No direct parent/child or spouse link is recorded between these people.' };
    }
    if (meaning === 'businesses') {
      const shared = [...(businesses.get(a.id) ?? [])].filter(([id]) => businesses.get(b.id)?.has(id));
      return shared.length
        ? {
            state: 'shared',
            text:
              'Shared through management or confirmed association: ' + shared.map(([, name]) => name).join(', '),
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
        text: (skills ? 'Shared recorded skills: ' : 'Shared recorded places: ') + shared.join(', '),
      };
    const incomplete = skills ? !left.length || !right.length : left.length < 3 || right.length < 3;
    if (incomplete)
      return { state: 'unknown', text: 'Unavailable or unrecorded information prevents a complete comparison.' };
    return { state: 'none', text: skills ? 'No shared recorded skills.' : 'No shared recorded places.' };
  };
}

export function RelationshipMatrix({ people, data, selectedId, selectPerson, settings, setting }: ViewProps) {
  const cell = useMemo(() => matrixIndex(data), [data]);
  const meaning = (settings.meaning ?? 'family') as Meaning;
  const focus = people.find((p) => p.id === selectedId);
  const others = focus ? people.filter((p) => p.id !== focus.id) : people;
  const perPage = groupSize - Number(Boolean(focus));
  const pages = Math.max(1, Math.ceil(others.length / perPage));
  const page = Math.min(Number(settings.page ?? 0), pages - 1);
  const group = [...(focus ? [focus] : []), ...others.slice(page * perPage, (page + 1) * perPage)];
  const [first, second] = JSON.parse(settings.cell ?? '[]') as string[];
  const left = group.find((p) => p.id === first),
    right = group.find((p) => p.id === second);
  return (
    <section className="panel matrix-panel" aria-label="People-by-people matrix">
      <div className="fm-heading">
        <div>
          <h2>Connections between people</h2>
          <p>
            {group.length} of {people.length.toLocaleString()} eligible people on both axes. Selecting a person
            keeps them on every page.
          </p>
        </div>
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
      </div>
      {group.length > 0 && (
        <div className="matrix-scroll">
          <table className="pair-matrix">
            <caption className="sr-only">{meanings[meaning]} between the same group of people</caption>
            <thead>
              <tr>
                <th scope="col">Person</th>
                {group.map((p) => (
                  <th key={p.id} scope="col">
                    <abbr title={p.displayName}>{p.id}</abbr>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {group.map((a) => (
                <tr key={a.id}>
                  <th scope="row">
                    <button onClick={() => selectPerson(a.id)}>
                      {a.displayName}
                      <small>{a.id}</small>
                    </button>
                  </th>
                  {group.map((b) => {
                    const result = cell(a, b, meaning);
                    return (
                      <td key={b.id}>
                        <button
                          className={'pair-cell ' + result.state}
                          title={result.text}
                          aria-pressed={a.id === first && b.id === second}
                          aria-label={'Inspect connection ' + a.id + ' and ' + b.id}
                          onClick={() => setting('cell', JSON.stringify([a.id, b.id]))}
                        >
                          {symbols[result.state]}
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
      <p className="pair-legend">
        ● Recorded connection　 – No matching recorded link　 ? Unavailable or incomplete　 ◆ Same person
      </p>
      {pages > 1 && (
        <div className="vis-tools">
          <button disabled={!page} onClick={() => setting('page', String(page - 1))}>
            Previous group
          </button>
          <span>
            Group {page + 1} of {pages}
          </span>
          <button disabled={page + 1 >= pages} onClick={() => setting('page', String(page + 1))}>
            Next group
          </button>
        </div>
      )}
      {left && right && (
        <section className="pair-explanation" aria-label="Cell explanation" aria-live="polite">
          <h3>
            {left.displayName} · {right.displayName}
          </h3>
          <p>{cell(left, right, meaning).text}</p>
        </section>
      )}
    </section>
  );
}
