import { lazy, Suspense, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { useResource } from '../api';
import { Avatar, State } from '../ui';
import type { VisualPerson, VisualisationSnapshot } from '../../shared/visualisation-contracts';
import { emptyFilters, matches, places, revalidateGroup, responsiveViews, views, type Exploration, type ViewProps } from './workspace';
import { CarriedStatus, ExploreGroup, type Carry } from './GroupControls';
import { AnalyticalView } from './AnalyticalView';
import { SceneWorkspace } from './SceneWorkspace';
import { validRecordedRoute } from './family-tree';
import './visualisations.css';

const Atlas = lazy(() => import('./Atlas').then((m) => ({ default: m.Atlas })));
const StarAtlas = lazy(() => import('./StarAtlas').then((m) => ({ default: m.StarAtlas })));
const FamilyMatrix = lazy(() => import('./FamilyMatrix').then((m) => ({ default: m.FamilyMatrix })));
const Networks = lazy(() => import('./Networks').then((m) => ({ default: m.Networks })));
const Geography = lazy(() => import('./Geography').then((m) => ({ default: m.Geography })));

type Props = {
  actor: string;
  revision: number;
  visitorPersonId?: string;
  henryPersonId?: string;
  tour?: boolean;
  endTour?: () => void;
  openPerson: (id: string) => void;
  exploration: Exploration;
  update: Dispatch<SetStateAction<Exploration>>;
  revalidate: boolean;
  validated: () => void;
};
const distinct = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b));

export function Visualisations(props: Props) {
  const [refresh, setRefresh] = useState(0);
  const result = useResource<VisualisationSnapshot>(props.actor, '/visualisations', props.revision + refresh, true, false);
  return (
    <State loading={result.loading} error={result.error}>
      {result.data && <Explorer {...props} data={result.data} refresh={() => setRefresh((r) => r + 1)} />}
    </State>
  );
}

function resetPosition(settings: Record<string, string>) {
  const positionKeys = ['atlasHistory', 'atlasSubject', 'history', 'camera', 'country', 'pair', 'page', 'focus', 'group'];
  return Object.fromEntries(
    Object.entries(settings).filter(
      ([key]) => !positionKeys.includes(key) && !key.startsWith('expanded-') && !key.startsWith('limit-'),
    ),
  );
}

function Scene(props: ViewProps) {
  switch (props.view) {
    case 'Diaspora globe': return <Atlas {...props} />;
    case 'Community galaxy': return <StarAtlas {...props} />;
    case 'World map': return <Geography {...props} />;
    case 'Community network':
    case 'Constellations': return <Networks {...props} />;
    case 'Family explorer':
    case 'Relationship matrix': return <FamilyMatrix {...props} />;
    default: return <AnalyticalView {...props} />;
  }
}

function Members({ people, select }: { people: VisualPerson[]; select: (id: string) => void }) {
  const [offset, setOffset] = useState(0);
  const page = Math.min(offset, Math.max(0, Math.floor((people.length - 1) / 12) * 12));
  return (
    <>
      <div className="vis-members">
        {people.slice(page, page + 12).map((p) => (
          <button key={p.id} aria-label={'Inspect ' + p.displayName + ' ' + p.id} onClick={() => select(p.id)}>
            {p.displayName} <small>{p.id}</small>
          </button>
        ))}
      </div>
      {people.length > 12 && (
        <div className="vis-tools">
          <button disabled={!page} onClick={() => setOffset(page - 12)}>
            Previous people
          </button>
          <span>
            {page + 1}–{Math.min(page + 12, people.length)} of {people.length}
          </span>
          <button disabled={page + 12 >= people.length} onClick={() => setOffset(page + 12)}>
            Next people
          </button>
        </div>
      )}
    </>
  );
}

function Explorer({
  data,
  refresh,
  exploration: x,
  update,
  openPerson,
  revalidate,
  validated,
  actor,
  revision,
  visitorPersonId,
  henryPersonId,
  tour,
  endTour,
}: Props & { data: VisualisationSnapshot; refresh: () => void }) {
  const detailPanel = useRef<HTMLElement>(null);
  const groupPanel = useRef<HTMLElement>(null);
  const narrowHeading = useRef<HTMLHeadingElement>(null);
  const group = x.inspection?.projectionId === data.projectionId ? x.inspection : undefined;
  const carried = useMemo(() => x.carried && revalidateGroup(x.carried, data), [x.carried, data]);
  const [resetKey, setResetKey] = useState(0);
  const [findSequence, setFindSequence] = useState(0);
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width: 760px)').matches);
  const loaded = useMemo(() => new Date().toLocaleTimeString(), [data]);
  const allPlaces = useMemo(() => distinct(data.people.flatMap(places)), [data]);
  const allSkills = useMemo(() => distinct(data.people.flatMap((p) => p.skills || [])), [data]);
  const filters = useMemo(() => {
    const filters = { ...x.filters };
    if (!allPlaces.includes(filters.place)) filters.place = '';
    if (!allSkills.includes(filters.skill)) filters.skill = '';
    if (
      revalidate &&
      filters.search &&
      !data.people.some((p) => matches(p, { ...emptyFilters, search: filters.search }))
    )
      filters.search = '';
    return filters;
  }, [x.filters, data, allPlaces, allSkills, revalidate]);
  const filtered = useMemo(() => data.people.filter((p) => matches(p, filters)), [data, filters]);
  const carriedMembers = useMemo(
    () => carried ? filtered.filter((p) => carried.ids.has(p.id)) : [], [carried, filtered],
  );
  const people = carried?.mode === 'only' ? carriedMembers : filtered;
  const highlighted = useMemo(
    () => carried?.mode === 'highlight' ? new Set(carriedMembers.map((p) => p.id)) : undefined,
    [carried?.mode, carriedMembers],
  );
  const groupMembers = useMemo(() => group ? people.filter(p => group.ids.has(p.id)) : [], [group, people]);
  const requestedRoute = x.view === 'Family explorer' ? x.recordedRoute : undefined;
  const recordedRoute = useMemo(() =>
    requestedRoute && requestedRoute.at(-1)?.id === x.selectedId && validRecordedRoute(requestedRoute, data, henryPersonId)
      ? requestedRoute : undefined,
    [requestedRoute, x.selectedId, data, henryPersonId],
  );
  const routeUnavailable = Boolean(requestedRoute && !recordedRoute);
  const person = routeUnavailable ? undefined : people.find((p) => p.id === x.selectedId);
  useEffect(() => {
    if (JSON.stringify(filters) !== JSON.stringify(x.filters) || (x.selectedId && !person))
      update((s) => ({ ...s, filters, selectedId: person?.id || '' }));
    if (revalidate) validated();
  }, [filters, x.filters, x.selectedId, person, update, revalidate, validated]);
  useEffect(() => {
    if ((x.inspection && !group) || x.carried !== carried) {
      update(s => ({
        ...s,
        inspection: s.inspection === x.inspection ? group : s.inspection,
        carried: s.carried === x.carried ? carried : s.carried,
      }));
    }
  }, [x.inspection, x.carried, group, carried, update]);
  useEffect(() => {
    const mq = matchMedia('(max-width: 760px)');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const resize = () => setNarrow(mq.matches);
    const reduce = () => {
      if (motion.matches) update((s) => ({ ...s, paused: true }));
    };
    mq.addEventListener('change', resize);
    motion.addEventListener('change', reduce);
    return () => {
      mq.removeEventListener('change', resize);
      motion.removeEventListener('change', reduce);
    };
  }, [update]);
  const go: ViewProps['go'] = (view) => {
    if (tour && view !== x.view) endTour?.();
    update((s) => ({
      ...s, view, inspection: undefined, recordedRoute: view === s.view ? s.recordedRoute : undefined,
      selectedId: view === 'Community network' && s.view !== view ? '' : s.selectedId,
    }));
  };
  const orbital = x.view === 'Diaspora globe' || x.view === 'Community galaxy';
  function selectPerson(id: string) {
    update((s) => ({ ...s, selectedId: id, recordedRoute: undefined, inspection: !orbital && s.inspection?.ids.has(id) ? s.inspection : undefined }));
    requestAnimationFrame(() => detailPanel.current?.focus());
  }
  const carry: Carry = (view, mode) => {
    if (!group || !groupMembers.length) return;
    const anonymousIds = new Set(data.people.filter(p => p.identityHidden && group.ids.has(p.id)).map(p => p.id));
    update(s => ({
      ...s, view, inspection: undefined, selectedId: '', recordedRoute: undefined,
      carried: { title: group.title, ids: group.ids, projectionId: group.projectionId, mode, anonymousIds,
        lostMembers: group.ids === carried?.ids ? carried.lostMembers : undefined },
    }));
    if (narrow) requestAnimationFrame(() => narrowHeading.current?.focus());
  };
  function inspectCarried() {
    if (!carried) return;
    const { title, ids, projectionId } = carried;
    update(s => ({ ...s, selectedId: '', recordedRoute: undefined, inspection: { title, ids, projectionId } }));
    requestAnimationFrame(() => groupPanel.current?.focus());
  }
  const carriedStatus = carried && <CarriedStatus group={carried} count={carriedMembers.length}
    inspect={inspectCarried} clear={() => update(s => ({
      ...s, carried: undefined, inspection: s.inspection?.ids === carried.ids ? undefined : s.inspection,
    }))} />;
  const settings = x.settings[x.view] || {};
  const scene: ViewProps = {
    data,
    people,
    highlighted,
    groupOnly: carried?.mode === 'only',
    carrying: Boolean(carried),
    view: x.view,
    selectedId: person?.id || '',
    visitorPersonId,
    recordedRoute,
    recordedRouteUnavailable: routeUnavailable,
    findSequence,
    selectPerson,
    clearInspection: () => update(s => ({
      ...s, inspection: undefined, selectedId: '', recordedRoute: undefined,
      settings: s.view === 'Community galaxy'
        ? {...s.settings, [s.view]: {...s.settings[s.view], group: ''}}
        : s.settings,
    })),
    go,
    settings,
    paused: x.paused,
    resetKey,
    inspectGroup: (title, ids, detail) => {
      const contributors = new Set(ids);
      const inspection = {
        title, detail, ids: new Set(people.filter((p) => contributors.has(p.id)).map((p) => p.id)),
        projectionId: data.projectionId,
      };
      requestAnimationFrame(() => groupPanel.current?.focus());
      update((s) => ({ ...s, inspection, selectedId: '' }));
    },
    setting: (key, value) =>
      update((s) => ({ ...s, inspection: orbital ? s.inspection : undefined, settings: { ...s.settings, [s.view]: { ...s.settings[s.view], [key]: value } } })),
  };
  const unavailable = narrow && !responsiveViews.includes(x.view);
  const setFilter = (key: keyof typeof filters, value: string) =>
    update((s) => ({ ...s, inspection: undefined, recordedRoute: undefined, filters: { ...s.filters, [key]: value } }));
  function findYourself() {
    if (!visitorPersonId) return;
    setFindSequence(n => n + 1);
    const visible = people.some(p => p.id === visitorPersonId);
    update(s => ({
      ...s, selectedId: visitorPersonId, inspection: undefined,
      filters: visible ? s.filters : emptyFilters,
      carried: visible ? s.carried : undefined,
    }));
  }
  function openFamily(id: string, fromId: string, relativeIndex = 0) {
    update(s => {
      const previous = s.settings['Family explorer'] || {};
      const currentPath = s.view === 'Family explorer' && previous.familyPath?.split('/').at(-1) === fromId
        ? previous.familyPath.split('/') : [fromId];
      const root = currentPath[0];
      const existingStep = currentPath.indexOf(id);
      const nextPath = existingStep < 0 ? [...currentPath, id] : currentPath.slice(0, existingStep + 1);
      const expandedKey = 'expanded-' + root;
      const expanded = new Set<string>(JSON.parse(previous[expandedKey] || '[]'));
      expanded.add(fromId);
      const limitKey = 'limit-' + currentPath.join('/');
      return {
        ...s, view: 'Family explorer', selectedId: id, inspection: undefined, recordedRoute: undefined,
        settings: { ...s.settings, 'Family explorer': {
          ...previous, focus: root, familyPath: nextPath.join('/'),
          [expandedKey]: JSON.stringify([...expanded]),
          [limitKey]: String(Math.max(Number(previous[limitKey] || 8), relativeIndex + 1)),
          arrival: String(Number(previous.arrival || 0) + 1),
        } },
      };
    });
  }
  if (!narrow || visitorPersonId) {
    return <SceneWorkspace scene={scene} group={group} groupMembers={groupMembers} person={person} carry={carry}
      actor={actor} revision={revision} fromHenry={visitorPersonId === henryPersonId} tour={tour} endTour={endTour}
      narrow={narrow} findYourself={findYourself} openFamily={openFamily}
      carriedStatus={carriedStatus}
      backToGroup={() => update(s => ({...s, selectedId:''}))}
      openPerson={openPerson} filters={filters} setFilter={setFilter} places={allPlaces} skills={allSkills}
      loaded={loaded} refresh={refresh}
      clearFilters={()=>update(s=>({...s, filters:emptyFilters, inspection:undefined}))}
      toggleMotion={()=>update(s=>({...s,paused:!s.paused}))}
      reset={()=>{
        setResetKey(k=>k+1);
        update(s=>({...s,selectedId:'',inspection:undefined,recordedRoute:undefined,
          settings:{...s.settings,[s.view]:orbital ? resetPosition(s.settings[s.view] || {}) : {}}}));
      }}
    ><Scene key={x.view} {...scene} /></SceneWorkspace>;
  }
  return (
    <section className="visualisations">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Visualisations</span>
          <h1 ref={narrowHeading} tabIndex={-1}>{x.view}</h1>
        </div>
        <div className="vis-load">
          <small>Loaded {loaded}</small>
          <button className="button secondary" onClick={refresh}>
            Refresh
          </button>
        </div>
      </div>
      <div className="vis-tabs" role="group" aria-label="Visualisation views">
        {views.map((view) => (
          <button aria-pressed={view === x.view} key={view} onClick={() => go(view)}>
            {view}
          </button>
        ))}
      </div>
      {carriedStatus}
      {unavailable ? (
        <div className="panel">
          <h2>Desktop required</h2>
          <p>{x.view} needs a wider screen.</p>
          <button onClick={() => go('Comparisons')}>Open Comparisons</button>
        </div>
      ) : (
        <>
          <div className="vis-filters">
            <label>
              Search people
              <input
                type="search"
                aria-label="Search people in visualisations"
                placeholder="Name, record, place or skill"
                value={filters.search}
                onChange={(e) => setFilter('search', e.target.value)}
              />
            </label>
            <label>
              Recorded place
              <select value={filters.place} onChange={(e) => setFilter('place', e.target.value)}>
                <option value="">All places</option>
                {allPlaces.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Recorded skill
              <select value={filters.skill} onChange={(e) => setFilter('skill', e.target.value)}>
                <option value="">All skills</option>
                {allSkills.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="vis-summary">
            <strong>{people.length.toLocaleString()} eligible people</strong>
            {(Object.keys(filters) as (keyof typeof filters)[])
              .filter((k) => filters[k])
              .map((k) => (
                <button className="vis-chip" key={k} onClick={() => setFilter(k, '')}>
                  {k} · {filters[k]} ×
                </button>
              ))}
            {Object.values(filters).some(Boolean) && (
              <button className="text-button" onClick={() => update((s) => ({ ...s, inspection: undefined, filters: emptyFilters }))}>
                Clear all
              </button>
            )}
          </div>
          <details className="vis-find" open={filters.search ? true : undefined}>
            <summary>Find and inspect a person</summary>
            <Members people={people} select={selectPerson} />
          </details>
          {person && (
            <aside ref={detailPanel} tabIndex={-1} className="vis-detail" aria-label="Selected person">
              <Avatar small private={person.identityHidden} name={person.displayName} />
              <div>
                <strong>{person.displayName}</strong>
                <small>
                  {[person.id, person.residence, person.skills?.join(', ')].filter(Boolean).join(' · ')}
                </small>
              </div>
              <button onClick={() => openPerson(person.id)}>Open profile</button>
              <button aria-label="Close person details" onClick={() => update((s) => ({ ...s, selectedId: '' }))}>
                ×
              </button>
            </aside>
          )}
          {group && (
            <aside ref={groupPanel} tabIndex={-1} className="vis-group">
              <div className="vis-tools">
                <h3>{group.title}{group.detail && ' · ' + group.detail}</h3>
                <button aria-label="Close group" onClick={() => update(s => ({...s,inspection:undefined}))}>
                  ×
                </button>
              </div>
              <p>{groupMembers.length} eligible people</p>
              <ExploreGroup key={group.title} view={x.view} carry={carry} narrow empty={!groupMembers.length} />
              <Members people={groupMembers} select={selectPerson} />
            </aside>
          )}
          {['Community network', 'Constellations', 'Family explorer', 'World map'].includes(x.view) && (
            <div className="vis-tools vis-camera">
              <button
                onClick={() => {
                  setResetKey((k) => k + 1);
                  update((s) => ({
                    ...s,
                    inspection: undefined,
                    settings: { ...s.settings, [s.view]: {} },
                  }));
                }}
              >
                Reset view
              </button>
            </div>
          )}
          <Suspense fallback={<p role="status">Loading view…</p>}>
            <div className="seven-content"><Scene key={x.view} {...scene} /></div>
          </Suspense>
        </>
      )}
    </section>
  );
}
