import { type ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { VisualPerson } from '../../shared/visualisation-contracts';
import { emptyFilters, matches, views, type Exploration, type Filters, type ViewProps } from './workspace';
import './scene-workspace.css';

type Panel = 'views' | 'filters' | 'find';
type Props = {
  scene: ViewProps;
  children: ReactNode;
  backToGroup: () => void;
  group: Exploration['inspection'];
  groupMembers: VisualPerson[];
  person?: VisualPerson;
  openPerson: (id: string) => void;
  filters: Filters;
  setFilter: (key: keyof Filters, value: string) => void;
  places: string[];
  skills: string[];
  loaded: string;
  refresh: () => void;
  clearFilters: () => void;
  toggleMotion: () => void;
  reset: () => void;
};

function PersonList({ people, choose }: { people: VisualPerson[]; choose: (p: VisualPerson) => void }) {
  const [offset, setOffset] = useState(0);
  const start = Math.min(offset, Math.max(0, Math.floor((people.length - 1) / 12) * 12));
  return (
    <div className="scene-records">
      {people.slice(start, start + 12).map((p) => (
        <button key={p.id} aria-label={'Inspect ' + p.displayName + ' ' + p.id} onClick={() => choose(p)}>
          <span>{p.displayName}</span>
          <small>{p.id} ↗</small>
        </button>
      ))}
      {people.length > 12 && <div className="scene-paging">
        <button disabled={!start} onClick={() => setOffset(start - 12)}>Previous</button>
        <small>{start + 1}–{Math.min(start + 12, people.length)} of {people.length.toLocaleString()}</small>
        <button disabled={start + 12 >= people.length} onClick={() => setOffset(start + 12)}>Next</button>
      </div>}
      {!people.length && <p>No matching people</p>}
    </div>
  );
}

export function SceneWorkspace(props: Props) {
  const { scene, filters, person, group } = props;
  const [panel, setPanel] = useState<Panel>();
  const [query, setQuery] = useState('');
  const nav = useRef<HTMLDivElement>(null);
  const finder = useRef<HTMLInputElement>(null);
  const inspector = useRef<HTMLElement>(null);
  const activeFilters = (Object.keys(filters) as (keyof Filters)[]).filter((key) => !!filters[key]);
  const destination = document.getElementById('scene-navigation');
  const globe = scene.view === 'Diaspora globe';
  const galaxy = scene.view === 'Community galaxy';
  useEffect(() => {
    if (!panel) return;
    function outside(e: PointerEvent) {
      if (!nav.current?.contains(e.target as Node)) setPanel(undefined);
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (panel === 'find') finder.current?.focus();
        else nav.current?.querySelector<HTMLElement>('[aria-expanded=true]')?.focus();
        setPanel(undefined);
      }
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', key);
    };
  }, [panel]);
  useEffect(() => {
    if (person || group) inspector.current?.focus({ preventScroll: true });
  }, [person?.id, group]);
  function go(view: ViewProps['view']) {
    setPanel(undefined);
    setQuery('');
    scene.go(view);
  }
  function choose(p: VisualPerson) {
    setPanel(undefined);
    setQuery('');
    scene.selectPerson(p.id);
  }
  const toolbar = (
    <div className="scene-nav" role="navigation" aria-label="Visualisation controls" ref={nav}>
      <div className="scene-switch">
        <button aria-label="Diaspora globe" aria-pressed={globe} onClick={() => go('Diaspora globe')}>
          Globe
        </button>
        <button aria-label="Community galaxy" aria-pressed={galaxy} onClick={() => go('Community galaxy')}>
          Galaxy
        </button>
        <button
          aria-expanded={panel === 'views'}
          aria-label="More views"
          onClick={() => setPanel(panel === 'views' ? undefined : 'views')}
        >
          {globe || galaxy ? 'More' : scene.view} ▾
        </button>
      </div>
      <input
        className="scene-find"
        ref={finder}
        type="search"
        aria-label="Find a person"
        placeholder="Find a person…"
        value={query}
        onClick={() => setPanel('find')}
        onFocus={() => setPanel('find')}
        onChange={(e) => {
          setQuery(e.target.value);
          setPanel('find');
        }}
      />
      <button
        className="scene-filter-toggle"
        aria-label="Filters"
        aria-expanded={panel === 'filters'}
        onClick={() => setPanel(panel === 'filters' ? undefined : 'filters')}
      >
        Filters{activeFilters.length ? ' · ' + activeFilters.length : ''}
      </button>
      {panel && (
        <div className="scene-popover">
          {panel === 'views' && (
            <div className="scene-menu">
              {views
                .filter((v) => v !== 'Diaspora globe' && v !== 'Community galaxy')
                .map((v) => (
                  <button aria-current={scene.view === v ? 'page' : undefined} key={v} onClick={() => go(v)}>
                    {v}
                  </button>
                ))}
            </div>
          )}
          {panel === 'find' && (
            <PersonList
              key={query}
              people={scene.people.filter((p) => matches(p, { ...emptyFilters, search: query }))}
              choose={choose}
            />
          )}
          {panel === 'filters' && (
            <div className="scene-filters">
              <label>
                Search within the scene
                <input
                  type="search"
                  aria-label="Search people in visualisations"
                  value={filters.search}
                  onChange={(e) => props.setFilter('search', e.target.value)}
                />
              </label>
              {(['place', 'skill'] as const).map((key) => (
                <label key={key}>
                  Recorded {key}
                  <select value={filters[key]} onChange={(e) => props.setFilter(key, e.target.value)}>
                    <option value="">All {key === 'place' ? 'places' : 'skills'}</option>
                    {(key === 'place' ? props.places : props.skills).map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
              ))}
              {activeFilters.length > 0 && <button onClick={props.clearFilters}>Clear all</button>}
              <div className="scene-refresh">
                <small>Loaded {props.loaded}</small>
                <button onClick={props.refresh}>Refresh</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
  return (
    <section className={'visualisations scene-workspace ' + (galaxy ? 'is-galaxy' : globe ? 'is-globe' : 'scene-seven scene-' + scene.view.toLowerCase().replaceAll(' ', '-'))}>
      {destination ? createPortal(toolbar, destination) : toolbar}
      <div className="scene-bay">
        <div className="scene-heading">
          <h1>{scene.view}</h1>
          <span>{scene.people.length.toLocaleString()} eligible people</span>
          <small className="scene-disclosure">Synthetic data</small>
          {activeFilters.map((key) => (
            <button
              key={key}
              aria-label={'Clear ' + key + ' filter'}
              onClick={() => props.setFilter(key, '')}
            >
              {filters[key]} ×
            </button>
          ))}
        </div>
        <div className="scene-actions">
          {(globe || galaxy || scene.view === 'Community network' || scene.view === 'Constellations') && <button aria-pressed={scene.paused} onClick={props.toggleMotion}>
            {scene.paused ? 'Resume motion' : 'Pause motion'}
          </button>}
          <button onClick={props.reset}>Reset view</button>
        </div>
        <Suspense
          fallback={
            <p className="scene-loading" role="status">
              Loading {scene.view}…
            </p>
          }
        >
          {globe || galaxy ? props.children : <div className="seven-content">{props.children}</div>}
        </Suspense>
      </div>
      {(person || group) && (
        <aside
          tabIndex={-1}
          ref={inspector}
          className={'scene-inspector ' + (group ? 'vis-group' : '')}
          aria-label={person ? 'Selected person' : 'Selected group'}
        >
          <div className="scene-inspector-top">
            <span>{person ? 'Person record' : 'Group members'}</span>
            <button
              aria-label={person ? 'Close person details' : 'Close group'}
              onClick={() => {
                if (globe) scene.setting('atlasSubject', '');
                if (scene.view === 'World map') scene.setting('geoPlace', '');
                if (scene.view === 'Connections flow') scene.setting('ribbon', '');
                scene.clearInspection();
              }}
            >
              ×
            </button>
          </div>
          {person ? (
            <>
              {group && <button className="scene-profile" onClick={props.backToGroup}>Back to group</button>}
              <h2>{person.displayName}</h2>
              <small>{person.id}</small>
              <dl>
                {[
                  ['Residence', person.residence],
                  ['Home area', person.homeArea],
                  ['Birthplace', person.birthplace],
                  ['Skills', person.skills?.join(' · ')],
                ].map(
                  ([label, value]) =>
                    value && (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ),
                )}
              </dl>
              <button className="scene-profile" onClick={() => props.openPerson(person.id)}>
                Open profile
              </button>
              {galaxy && <div id="galaxy-inspector-tools" />}
              {!globe && !galaxy && <div id="scene-inspector-tools" />}
            </>
          ) : (
            group && (
              <>
                <h2>{group.title}</h2>
                <p>{props.groupMembers.length} eligible people</p>
                <PersonList key={group.title} people={props.groupMembers} choose={choose} />
              </>
            )
          )}
        </aside>
      )}
    </section>
  );
}
