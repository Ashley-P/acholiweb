import { useMemo, useState } from 'react';
import type { VisualBusiness, VisualPerson } from '../../shared/visualisation-contracts';
import { emptyFilters, matches, places, type ViewProps } from './workspace';
import { visibleBusinessLinks } from './arrangements';
import { ConnectionsFlow } from './ConnectionsFlow';

import './analytical-scenes.css';

const dimensions = [
  'Current residence',
  'Home area',
  'Recorded skills',
  'Business sectors',
  'Birth decade',
] as const;
type Dimension = (typeof dimensions)[number];
type Bucket = { people: Set<string>; entities: Set<string> };
type Chart = { rows: Map<string, Bucket>; denominator: number; memberships: number };

function countLabel(count: number, unit: 'people' | 'businesses') {
  return count + ' ' + (count === 1 ? (unit === 'people' ? 'person' : 'business') : unit);
}

function buildChart(
  dimension: Dimension,
  people: VisualPerson[],
  links: Map<string, VisualBusiness[]>,
  businessMode: boolean,
): Chart {
  const rows = new Map<string, Bucket>();
  const entities = new Set<string>();
  let memberships = 0;
  function add(label: string, person: string, entity = person, recorded = true) {
    // Missing values have their own key even when a custom category has the same label.
    label = (recorded ? 'value:' : 'missing:') + label;
    let bucket = rows.get(label);
    if (!bucket) {
      bucket = { people: new Set(), entities: new Set() };
      rows.set(label, bucket);
    }
    if (recorded && !bucket.entities.has(entity)) memberships++;
    bucket.people.add(person);
    bucket.entities.add(entity);
    entities.add(entity);
  }
  for (const p of people) {
    if (dimension === 'Business sectors') {
      const businesses = links.get(p.id) || [];
      if (!businesses.length && !businessMode) add('No visible business link', p.id, p.id, false);
      for (const b of businesses) add(b.category || 'Sector unavailable', p.id, businessMode ? b.id : p.id);
    } else if (dimension === 'Recorded skills') {
      if (p.skills?.length) for (const skill of p.skills) add(skill, p.id);
      else add(p.skills ? 'No skills recorded' : 'Unavailable', p.id, p.id, false);
    } else {
      const value =
        dimension === 'Birth decade'
          ? p.birthYear == null
            ? null
            : Math.floor(p.birthYear / 10) * 10 + 's'
          : dimension === 'Home area'
            ? p.homeArea
            : p.residence;
      add(value || 'Unavailable', p.id, p.id, Boolean(value));
    }
  }
  return { rows, denominator: entities.size, memberships };
}

function Comparisons({ data, people, highlighted, settings, setting, inspectGroup, clearInspection }: ViewProps) {
  const links = useMemo(() => {
    const map = new Map<string, VisualBusiness[]>();
    for (const { personId, business } of visibleBusinessLinks(data)) {
      const list = map.get(personId) || [];
      list.push(business);
      map.set(personId, list);
    }
    return map;
  }, [data]);
  const percentage = settings.unit !== 'count';
  const businessMode = settings.sectors === 'businesses';
  const active = dimensions.find((dimension) => dimension === settings.dimension) ?? dimensions[0];
  const cohorts = useMemo(
    () =>
      ['A', 'B'].map((id) => {
        const defaultPlace =
          id === 'B' && data.people.some((p) => places(p).includes('Gulu City, Uganda'))
            ? 'Gulu City, Uganda'
            : '';
        const place = settings['place' + id] ?? defaultPlace;
        const name = settings['name' + id] || (id === 'B' && place ? 'Group B · ' + place : 'Group ' + id);
        const filters = {
          ...emptyFilters,
          place,
          skill: settings['skill' + id] || '',
          search: settings['search' + id] || '',
        };
        return { id, name, people: people.filter((p) => matches(p, filters)), filters };
      }),
    [people, data, settings],
  );
  const charts = useMemo(
    () =>
      dimensions.map((dimension) => {
        const groups = cohorts.map((g) => buildChart(dimension, g.people, links, businessMode));
        const score = (chart: Chart, key: string) => {
          const n = chart.rows.get(key)?.entities.size ?? 0;
          return percentage && chart.denominator ? n / chart.denominator : n;
        };
        const scoreKey = (key: string) => Math.max(...groups.map((chart) => score(chart, key)));
        const keys = [...new Set(groups.flatMap((c) => [...c.rows.keys()]))].sort(
          (a, b) => scoreKey(b) - scoreKey(a) || a.localeCompare(b),
        );
        const peak = percentage || !keys.length ? 1 : Math.max(1, scoreKey(keys[0]));
        return {
          dimension,
          groups,
          keys,
          width: (chart: Chart, key: string) => (score(chart, key) * 100) / peak,
        };
      }),
    [cohorts, links, businessMode, percentage],
  );
  const chart = charts.find((c) => c.dimension === active)!;
  const contributions = useMemo(
    () => highlighted?.size ? cohorts.map((g) =>
      buildChart(active, g.people.filter((p) => highlighted.has(p.id)), links, businessMode)) : undefined,
    [highlighted, cohorts, active, links, businessMode],
  );
  const unit = active === 'Business sectors' && businessMode ? 'businesses' : 'people';
  const choices = (values: string[]) => [...new Set(values)].sort().map((v) => <option key={v}>{v}</option>);
  const [limits, setLimits] = useState<Partial<Record<Dimension, number>>>({});
  const limit = limits[active] || 7;
  function change(key: string, value: string) {
    clearInspection();
    setting(key, value);
  }
  return (
    <div className="comparison-spread">
      <div className="comparison-controls">
        <details className="vis-cohorts">
          <summary>Comparison groups · {cohorts.map((g) => g.name).join(' / ')}</summary>
          <div className="vis-pair">
            {cohorts.map((g) => (
              <fieldset key={g.id}>
                <legend>Filter group {g.id}</legend>
                <label>
                  Group name
                  <input
                    value={settings['name' + g.id] ?? g.name}
                    onChange={(e) => change('name' + g.id, e.target.value)}
                  />
                </label>
                <label>
                  Search
                  <input value={g.filters.search} onChange={(e) => change('search' + g.id, e.target.value)} />
                </label>
                <label>
                  Place
                  <select value={g.filters.place} onChange={(e) => change('place' + g.id, e.target.value)}>
                    <option value="">All places</option>
                    {choices(data.people.flatMap(places))}
                  </select>
                </label>
                <label>
                  Skill
                  <select value={g.filters.skill} onChange={(e) => change('skill' + g.id, e.target.value)}>
                    <option value="">All skills</option>
                    {choices(data.people.flatMap((p) => p.skills || []))}
                  </select>
                </label>
              </fieldset>
            ))}
          </div>
        </details>
        <div className="vis-tools">
          <label>
            Measure
            <select value={percentage ? 'percent' : 'count'} onChange={(e) => change('unit', e.target.value)}>
              <option value="count">Counts</option>
              <option value="percent">Percentages</option>
            </select>
          </label>
          {active === 'Business sectors' && (
            <label>
              Sector measure
              <select
                value={businessMode ? 'businesses' : 'people'}
                onChange={(e) => change('sectors', e.target.value)}
              >
                <option value="people">People</option>
                <option value="businesses">Businesses</option>
              </select>
            </label>
          )}
        </div>
      </div>
      <section className="vis-chart comparison-chart" aria-label={active + ' comparison'}>
        <div className="comparison-chart-title">
          <h2>{active}</h2>
          <span>{percentage ? 'Share of group' : 'Distinct ' + unit}</span>
        </div>
        <div className="comparison-legend">
          {chart.groups.map((g, i) => (
            <div key={cohorts[i].id}>
              <i className={'ink-' + i} />
              <span>{cohorts[i].name}</span>
              <small>
                {countLabel(g.denominator, unit)}
                {(active === 'Recorded skills' || active === 'Business sectors') &&
                  ' · ' + g.memberships + ' recorded memberships'}
              </small>
            </div>
          ))}
        </div>
        <div className="comparison-plot" key={active}>
          {!chart.keys.length && <p>No matching records</p>}
          {chart.keys.slice(0, limit).map((key) => {
            const label = key.slice(key.indexOf(':') + 1);
            return (
              <div className="comparison-row" key={key}>
                <strong>{label}</strong>
                <div className="comparison-pair">
                  {chart.groups.map((g, i) => {
                    const bucket = g.rows.get(key),
                      n = bucket?.entities.size ?? 0;
                    const contribution = contributions?.[i].rows.get(key)?.entities.size ?? 0;
                    const value = percentage
                      ? g.denominator
                        ? ((100 * n) / g.denominator).toFixed(1) + '%'
                        : '—'
                      : String(n);
                    return (
                      <button
                        key={cohorts[i].id}
                        disabled={!n}
                        aria-label={
                          cohorts[i].name + ', ' + label + ', ' + n + ' of ' + countLabel(g.denominator, unit) +
                          (contribution ? ', ' + countLabel(contribution, unit) + ' highlighted' : '')
                        }
                        onClick={() =>
                          inspectGroup(cohorts[i].name + ' · ' + label, [
                            ...(bucket?.people || []),
                          ], countLabel(n, unit))
                        }
                      >
                        <i className={'ink-' + i} style={{ width: chart.width(g, key) + '%' }} />
                        {contribution > 0 && <i className="carried-bar"
                          style={{ width: chart.width(g, key) * contribution / n + '%' }} />}
                        <small>{value}{contribution > 0 && ' · ' + contribution + ' highlighted'}</small>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {chart.keys.length > 7 && (
            <button
              className="comparison-more"
              onClick={() =>
                setLimits((v) => ({ ...v, [active]: limit >= chart.keys.length ? 7 : limit + 12 }))
              }
            >
              {limit >= chart.keys.length ? 'Show fewer categories' : 'Show more categories'}
            </button>
          )}
        </div>
      </section>
      <nav className="comparison-previews" aria-label="Comparison measures">
        {charts.map((preview) => (
          <button
            key={preview.dimension}
            aria-pressed={preview.dimension === active}
            onClick={() => change('dimension', preview.dimension)}
          >
            <span>{preview.dimension}</span>
            <span className="mini-chart" aria-hidden="true">
              {preview.keys.slice(0, 4).map((key) => (
                <span key={key}>
                  {preview.groups.map((g, i) => (
                    <i key={i} className={'ink-' + i} style={{ width: preview.width(g, key) + '%' }} />
                  ))}
                </span>
              ))}
            </span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export function AnalyticalView(props: ViewProps) {
  if (props.view === 'Comparisons') return <Comparisons {...props} />;
  if (props.view === 'Connections flow') return <ConnectionsFlow {...props} />;
  return null;
}
