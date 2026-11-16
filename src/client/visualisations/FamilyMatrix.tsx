import { useMemo } from 'react';
import { familyBranches, familyIndex, type Branch } from './family-tree';
import type { ViewProps } from './workspace';
import { RelationshipMatrix } from './RelationshipMatrix';
import './family-matrix.css';

function radialPositions(root: Branch) {
  const nodes: { branch: Branch; x: number; y: number; parent?: { x: number; y: number } }[] = [];
  const weights = new Map<Branch, number>();
  let depth = 1;
  function weight(node: Branch): number {
    depth = Math.max(depth, node.depth);
    const sum = Math.max(
      1,
      node.children.reduce((total, child) => total + weight(child), 0),
    );
    weights.set(node, sum);
    return sum;
  }
  weight(root);
  function place(branch: Branch, start: number, end: number, parent?: { x: number; y: number }) {
    const angle = (start + end) / 2;
    const radius = (branch.depth * 142) / depth;
    const point = { x: 215 + Math.cos(angle) * radius, y: 185 + Math.sin(angle) * radius };
    nodes.push({ branch, ...point, parent });
    let cursor = start;
    for (const child of branch.children) {
      const stop = cursor + ((end - start) * weights.get(child)!) / weights.get(branch)!;
      place(child, cursor, stop, point);
      cursor = stop;
    }
  }
  place(root, -Math.PI / 2, Math.PI * 1.5);
  return nodes;
}

function FamilyExplorer({ data, people, selectedId, settings, setting, selectPerson }: ViewProps) {
  const index = useMemo(() => familyIndex(data.relationships), [data.relationships]);
  const eligible = useMemo(() => new Map(people.map((person) => [person.id, person])), [people]);
  const root = eligible.get(selectedId) ?? people[0];
  if (!root) return <p>No people match these filters.</p>;
  const expandedKey = 'expanded-' + root.id;
  const expanded = new Set<string>(JSON.parse(settings[expandedKey] ?? '[]'));
  const tree = familyBranches(root, eligible, index, expanded, settings);
  const radial = settings.arrangement === 'radial';
  const nodes = radial ? radialPositions(tree) : [];
  function toggle(id: string) {
    if (expanded.has(id)) expanded.delete(id);
    else expanded.add(id);
    setting(expandedKey, JSON.stringify([...expanded]));
  }
  function row(node: Branch) {
    const { person } = node;
    const label = person.displayName + ' ' + person.id;
    return (
      <li key={node.key}>
        <div className="kin-card">
          <button
            className="kin-inspect"
            aria-label={'Inspect relative ' + label}
            onClick={() => selectPerson(person.id)}
          >
            <span>
              {node.path}
              {node.reference ? ' · Shared record reference' : ''}
            </span>
            <strong>{person.displayName}</strong> <small>{person.id}</small>
          </button>
          {node.depth > 0 && node.available > 0 && (
            <button
              className="kin-expand"
              aria-label={(node.expanded ? 'Collapse ' : 'Expand ') + label}
              aria-expanded={node.expanded}
              onClick={() => toggle(person.id)}
            >
              {node.expanded ? '−' : '+'}
            </button>
          )}
        </div>
        {node.children.length > 0 && <ul>{node.children.map(row)}</ul>}
        {node.expanded && node.children.length < node.available && (
          <button
            className="text-button"
            onClick={() => setting('limit-' + node.key, String(node.children.length + 8))}
          >
            Show more relatives ({node.available - node.children.length} remaining)
          </button>
        )}
      </li>
    );
  }
  return (
    <section className="panel kin-panel">
      <div className="fm-heading">
        <div>
          <h2>Family of {root.displayName}</h2>
          <p>Follow each path from the focus person. Siblings share a recorded parent.</p>
        </div>
        <label>
          Family arrangement
          <select value={radial ? 'radial' : 'tree'} onChange={(e) => setting('arrangement', e.target.value)}>
            <option value="tree">Branch tree</option>
            <option value="radial">Radial</option>
          </select>
        </label>
      </div>
      {people.length !== data.people.length && (
        <p>
          The diagram includes relatives who match the current filters. Clear filters to explore other branches.
        </p>
      )}
      {radial && (
        <svg className="kin-radial" viewBox="0 0 430 370" role="group" aria-label="Radial family diagram">
          {nodes
            .filter((n) => n.parent)
            .map((n) => (
              <line key={n.branch.key} x1={n.parent!.x} y1={n.parent!.y} x2={n.x} y2={n.y} />
            ))}
          {nodes.map(({ branch, x, y }) => (
            <g
              key={branch.key}
              role="button"
              tabIndex={0}
              aria-label={
                'Radial point ' + branch.person.displayName + ' ' + branch.person.id + ', ' + branch.path
              }
              onClick={() => selectPerson(branch.person.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  selectPerson(branch.person.id);
                }
              }}
            >
              <title>
                {branch.person.displayName} · {branch.path}
              </title>
              <circle
                cx={x}
                cy={y}
                r={branch.depth ? 7 : 12}
                className={branch.reference ? 'reference' : branch.depth ? '' : 'root'}
              />
              {nodes.length < 22 || !branch.depth ? (
                <text x={x} y={y + 21} textAnchor="middle">
                  {branch.person.displayName.length > 18
                    ? branch.person.displayName.slice(0, 16) + '…'
                    : branch.person.displayName}
                  {nodes.length < 12 && branch.depth <= 1 && (
                    <tspan className="kin-radial-role" x={x} dy="11">
                      {branch.path}
                    </tspan>
                  )}
                </text>
              ) : null}
            </g>
          ))}
        </svg>
      )}
      <ul className="kin-tree" aria-label="Recorded family branches">
        {row(tree)}
      </ul>
      {!tree.available && <p>No family links to show in this selection.</p>}
    </section>
  );
}

export function FamilyMatrix(props: ViewProps) {
  return props.view === 'Family explorer' ? <FamilyExplorer {...props} /> : <RelationshipMatrix {...props} />;
}
