import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { bases, type Basis } from './arrangements';
import { StarField, type CameraPose } from './star-field';
import { starLayout } from './star-layout';
import type { ViewProps } from './workspace';
import './star-atlas.css';

type Destination = { basis: Basis; group: string; person: string };
type Checkpoint = Destination & { pose: CameraPose };
type Trail = { projection: string; items: Checkpoint[] };

const hints: Record<Basis, string> = {
  'Family connections': 'Groups follow recorded parent, child and spouse links.',
  'Recorded skills': 'People with several skills sit between their groups.',
  'Business sector': 'People with several visible sectors sit between their groups.',
  'Birth decade': 'Groups follow the decade of recorded birth.',
  'Home area': 'Groups use recorded home areas.',
  'Current residence': 'Groups use recorded residences.',
};

function trail(settings: ViewProps['settings'], projection: string): Checkpoint[] {
  try {
    const parsed: Trail = JSON.parse(settings.history ?? 'null');
    return parsed?.projection === projection && Array.isArray(parsed.items) ? parsed.items : [];
  } catch {
    return [];
  }
}
function cameraSetting(raw?: string): CameraPose | null {
  if (!raw) return null;
  try {
    const pose = JSON.parse(raw);
    return Array.isArray(pose) && pose.length === 6 && pose.every(Number.isFinite) ? pose : null;
  } catch {
    return null;
  }
}

export function StarAtlas(props: ViewProps) {
  const { people, data, selectedId, settings } = props;
  const basis = bases.find((b) => b === settings.basis) ?? bases[0];
  const layoutData = useMemo(() => props.groupOnly ? { ...data, people } : data,
    [data, people, props.groupOnly]);
  const layout = useMemo(() => starLayout(people, layoutData, basis), [people, layoutData, basis]);
  const group = layout.clusters.get(settings.group || '');
  const selected = layout.stars[layout.index.get(selectedId) ?? -1];
  const relatives = useMemo(() => {
    if (!selectedId) return [];
    return data.relationships.flatMap((edge) => {
      const from = edge.fromId === selectedId;
      if (!from && edge.toId !== selectedId) return [];
      const index = layout.index.get(from ? edge.toId : edge.fromId);
      if (index === undefined) return [];
      const person = layout.stars[index].person;
      const role =
        edge.type === 'parent'
          ? from
            ? 'Child'
            : 'Parent'
          : edge.status === 'past'
            ? 'Past spouse'
            : 'Current spouse';
      return [{ index, name: person.displayName, id: person.id, role, edgeId: edge.id }];
    });
  }, [selectedId, data, layout]);
  const host = useRef<HTMLDivElement>(null);
  const field = useRef<StarField | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [portal, setPortal] = useState<HTMLElement | null>(null);
  const [details, setDetails] = useState(false);
  const current = useRef(props);
  current.current = props;
  const destination: Destination = { basis, group: group?.id || '', person: selectedId };
  const previous = useRef<Destination | null>(null);
  const reset = useRef(props.resetKey);
  const history = useRef<Checkpoint[]>(trail(settings, data.projectionId));
  const returning = useRef<Checkpoint | null>(null);
  const [depth, setDepth] = useState(history.current.length);
  function saveHistory(items: Checkpoint[]) {
    history.current = items.slice(-24);
    setDepth(history.current.length);
    current.current.setting(
      'history',
      JSON.stringify({ projection: current.current.data.projectionId, items: history.current }),
    );
  }
  function chooseGroup(id: string, targetBasis: Basis = basis) {
    const nextLayout = targetBasis === basis ? layout : starLayout(people, layoutData, targetBasis);
    const next = nextLayout.clusters.get(id);
    if (targetBasis !== basis) props.setting('basis', targetBasis);
    props.setting('group', next?.id ?? '');
    if (next) props.inspectGroup(next.label, next.members);
    else props.clearInspection();
  }
  const pick = useRef<(id: string, group: string) => void>(() => {});
  pick.current = (personId, groupId) => {
    if (personId) props.selectPerson(personId);
    else chooseGroup(groupId);
  };
  function back() {
    const items = [...history.current];
    let prior: Checkpoint | undefined;
    while ((prior = items.pop())) {
      if (prior.person && !layout.index.has(prior.person)) continue;
      if (prior.group) {
        const oldLayout = prior.basis === basis ? layout : starLayout(people, layoutData, prior.basis);
        if (!oldLayout.clusters.has(prior.group)) continue;
      }
      break;
    }
    saveHistory(items);
    if (!prior) return;
    returning.current = prior;
    props.setting('basis', prior.basis);
    props.setting('group', prior.group);
    if (prior.person) props.selectPerson(prior.person);
    else if (prior.group) chooseGroup(prior.group, prior.basis);
    else props.clearInspection();
  }
  useLayoutEffect(() => {
    setPortal(selectedId ? document.getElementById('galaxy-inspector-tools') : null);
  }, [selectedId]);
  useLayoutEffect(() => {
    if (!host.current || unavailable) return;
    try {
      field.current = new StarField(
        host.current,
        (p, g) => pick.current(p, g),
        (pose) => current.current.setting('camera', JSON.stringify(pose)),
        () => setUnavailable(true),
      );
    } catch {
      setUnavailable(true);
    }
    return () => {
      field.current?.dispose();
      field.current = null;
    };
  }, [unavailable]);
  useLayoutEffect(() => {
    const engine = field.current;
    if (!engine) return;
    const old = previous.current;
    const projectionChanged = reset.current !== props.resetKey;
    const restoring = returning.current;
    const changed =
      old && (old.person !== selectedId || old.group !== destination.group || old.basis !== basis);
    if (changed && !restoring && !projectionChanged)
      saveHistory([...history.current, { ...old, pose: engine.pose() }]);
    const rearranging = old?.basis !== basis && !!old;
    engine.setLayout(layout, selectedId, rearranging && !restoring);
    engine.decorate(destination.group, selectedId, relatives);
    if (projectionChanged) {
      reset.current = props.resetKey;
      history.current = [];
      setDepth(0);
      engine.home(false);
    } else if (restoring) {
      engine.restore(restoring.pose);
      props.setting('camera', JSON.stringify(restoring.pose));
      returning.current = null;
    } else if (!old) {
      const pose = cameraSetting(settings.camera);
      if (pose) engine.restore(pose);
      else engine.focus(destination.group, selectedId, false);
    } else if (changed && !(rearranging && selectedId === old.person && selectedId)) {
      engine.focus(destination.group, selectedId, true);
    }
    previous.current = destination;
  }, [layout, basis, group?.id, selectedId, relatives, props.resetKey]);
  useLayoutEffect(() => field.current?.setHighlight(props.highlighted), [layout, props.highlighted, unavailable]);
  useEffect(() => field.current?.setPaused(props.paused), [props.paused]);
  const groupTitle = group?.label.replace(/^Family links · /, '');
  return (
    <section className="star-atlas" aria-label="Galaxy exploration">
      <div className="star-field" ref={host} />
      {unavailable && (
        <div className="star-fallback" role="status">
          <h2>3D rendering is unavailable</h2>
          <p>Explore the recorded links in the community network.</p>
          <button onClick={() => props.go('Community network')}>Open Community network</button>
        </div>
      )}
      {!unavailable && !people.length && <p className="star-empty">No people match these filters.</p>}
      {!unavailable && (
        <div className="star-instruments">
          <div className="star-arrangement">
            <label>
              Arrange by
              <select
                value={basis}
                onChange={(e) => {
                  props.setting('basis', e.target.value);
                  props.setting('group', '');
                  if (!selectedId) props.clearInspection();
                }}
              >
                {bases.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </label>
            <label>
              Highlight group
              <select value={group?.id ?? ''} onChange={(e) => chooseGroup(e.target.value)}>
                <option value="">All groups</option>
                {[...layout.clusters.values()].map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label} · {g.members.length.toLocaleString()}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="star-info"
              aria-label="About this arrangement"
              aria-expanded={details}
              onClick={() => setDetails(!details)}
            >
              ⓘ
            </button>
            {details && (
              <div className="star-note">
                <b>
                  {people.length.toLocaleString()} of {people.length.toLocaleString()} people
                </b>
                <p>
                  One star per person. {hints[basis]}{' '}
                  {basis === 'Family connections' ? 'Unlinked people share a display area.' : ''}
                </p>
                <p>Distance and brightness describe the layout. Drag to orbit and scroll to zoom.</p>
              </div>
            )}
          </div>
          <div className="star-navigation">
            <button disabled={!depth} onClick={back}>
              Back
            </button>
            {(
              [
                ['left', 'Orbit left', '↶'],
                ['right', 'Orbit right', '↷'],
                ['in', 'Zoom in', '+'],
                ['out', 'Zoom out', '−'],
              ] as const
            ).map(([action, label, icon]) => (
              <button
                key={action}
                aria-label={label}
                title={label}
                onClick={() => field.current?.nudge(action)}
              >
                {icon}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="star-status" aria-live="polite">
        {selected
          ? selected.person.displayName
          : groupTitle || layout.clusters.size.toLocaleString() + ' groups'}
        <span> · One star per person</span>
      </div>
      {portal &&
        selected &&
        createPortal(
          <div className="star-inspection">
            {!!relatives.length && (
              <>
                <h3>Recorded family links</h3>
                {relatives.map((r) => (
                  <button
                    key={r.edgeId}
                    aria-label={'Follow ' + r.name}
                    onClick={() => props.selectPerson(r.id)}
                  >
                    <span>{r.name}</span>
                    <small>{r.role} ↗</small>
                  </button>
                ))}
              </>
            )}
            {!!selected.person.skills?.length && (
              <>
                <h3>Explore skill groups</h3>
                {[...new Set(selected.person.skills)].map((skill) => (
                  <button
                    key={skill}
                    aria-label={'Explore ' + skill}
                    aria-pressed={basis === 'Recorded skills' && group?.id === 'value:' + skill}
                    onClick={() => {
                      props.setting('basis', 'Recorded skills');
                      props.setting('group', 'value:' + skill);
                    }}
                  >
                    {skill} ↗
                  </button>
                ))}
              </>
            )}
          </div>,
          portal,
        )}
    </section>
  );
}
