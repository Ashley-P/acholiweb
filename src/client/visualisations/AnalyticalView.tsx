import { useMemo, useState } from 'react';
import type { VisualBusiness, VisualPerson } from '../../shared/visualisation-contracts';
import { emptyFilters, matches, places, type ViewProps } from './workspace';
import { visibleBusinessLinks } from './arrangements';
import { ConnectionsFlow } from './ConnectionsFlow';

const dimensions = [
  'Current residence',
  'Home area',
  'Recorded skills',
  'Birth decade',
  'Business sectors',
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

function Comparisons({ data, people, settings, setting, inspectGroup }: ViewProps) {
  const links = useMemo(() => {
    const map = new Map<string, VisualBusiness[]>();
    for (const { personId, business } of visibleBusinessLinks(data)) {
      const list = map.get(personId) || [];
      list.push(business);
      map.set(personId, list);
    }
    return map;
  }, [data]);
  const percentage = settings.unit === 'percent',
    businessMode = settings.sectors === 'businesses';
  const cohorts = ['A', 'B'].map((id) => {
    const defaultPlace =
      id === 'B' && data.people.some((p) => places(p).includes('Gulu City, Uganda')) ? 'Gulu City, Uganda' : '';
    const place = settings['place' + id] ?? defaultPlace;
    const name = settings['name' + id] || (id === 'B' && place ? 'Group B · ' + place : 'Group ' + id);
    const filters = {
      ...emptyFilters,
      place,
      skill: settings['skill' + id] || '',
      search: settings['search' + id] || '',
    };
    return { id, name, people: people.filter((p) => matches(p, filters)), filters };
  });
  const choices = (values: string[]) => [...new Set(values)].sort().map((v) => <option key={v}>{v}</option>);
  const [limits, setLimits] = useState<Partial<Record<Dimension, number>>>({});
  return (
    <>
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
                  onChange={(e) => setting('name' + g.id, e.target.value)}
                />
              </label>
              <label>
                Search
                <input value={g.filters.search} onChange={(e) => setting('search' + g.id, e.target.value)} />
              </label>
              <label>
                Place
                <select value={g.filters.place} onChange={(e) => setting('place' + g.id, e.target.value)}>
                  <option value="">All places</option>
                  {choices(data.people.flatMap(places))}
                </select>
              </label>
              <label>
                Skill
                <select value={g.filters.skill} onChange={(e) => setting('skill' + g.id, e.target.value)}>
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
          <select value={percentage ? 'percent' : 'count'} onChange={(e) => setting('unit', e.target.value)}>
            <option value="count">Counts</option>
            <option value="percent">Percentages</option>
          </select>
        </label>
        <label>
          Sector measure
          <select
            value={businessMode ? 'businesses' : 'people'}
            onChange={(e) => setting('sectors', e.target.value)}
          >
            <option value="people">People</option>
            <option value="businesses">Businesses</option>
          </select>
        </label>
      </div>
      <p className="vis-caption">
        People may belong to both groups and to several skills or sectors. Each bar counts distinct records within
        its group.
      </p>
      <div className="vis-charts">
        {dimensions.map((dimension) => {
          const charts = cohorts.map((g) => buildChart(dimension, g.people, links, businessMode));
          function strongestMeasure(label: string) {
            return Math.max(...charts.map((chart) => {
              const count = chart.rows.get(label)?.entities.size ?? 0;
              return percentage && chart.denominator ? count / chart.denominator : count;
            }));
          }
          const labels = [...new Set(charts.flatMap((c) => [...c.rows.keys()]))].sort(
            (a, b) => strongestMeasure(b) - strongestMeasure(a) || a.localeCompare(b),
          );
          const unit = dimension === 'Business sectors' && businessMode ? 'businesses' : 'people';
          const peak = Math.max(1, ...charts.flatMap((c) => [...c.rows.values()].map((b) => b.entities.size)));
          const limit = limits[dimension] || 6;
          return (
            <section className="vis-chart panel" key={dimension}>
              <h2>{dimension}</h2>
              <div className="vis-legend">
                {charts.map((c, i) => (
                  <span key={i}>
                    <i className={'swatch tone' + i} />
                    {cohorts[i].name} · {countLabel(c.denominator, unit)}
                    {(dimension === 'Recorded skills' || dimension === 'Business sectors') &&
                      ' · ' + c.memberships + ' recorded memberships'}
                  </span>
                ))}
              </div>
              {!labels.length && <p>No matching records</p>}
              {labels.slice(0, limit).map((key) => {
                const label = key.slice(key.indexOf(':') + 1);
                return (
                  <div className="vis-rank" key={key}>
                    <b>{label}</b>
                    {charts.map((c, i) => {
                      const bucket = c.rows.get(key),
                        n = bucket?.entities.size || 0,
                        percent = c.denominator ? (n / c.denominator) * 100 : 0;
                      const measure = percentage ? percent.toFixed(1) + '%' : String(n);
                      return (
                        <button
                          key={i}
                          disabled={!n}
                          title={cohorts[i].name + ' · ' + n + ' of ' + countLabel(c.denominator, unit)}
                          aria-label={
                            cohorts[i].name + ', ' + label + ', ' + n + ' of ' + countLabel(c.denominator, unit)
                          }
                          onClick={() =>
                            inspectGroup(cohorts[i].name + ' · ' + label + ' · ' + countLabel(n, unit), [
                              ...(bucket?.people || []),
                            ])
                          }
                        >
                          <span className="vis-track">
                            <i
                              className={'tone' + i}
                              style={{ width: (percentage ? percent : (n / peak) * 100) + '%' }}
                            />
                          </span>
                          <small>{measure}</small>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
              {labels.length > 6 && (
                <button
                  className="text-button"
                  onClick={() =>
                    setLimits((v) => ({ ...v, [dimension]: limit >= labels.length ? 6 : limit + 12 }))
                  }
                >
                  {limit >= labels.length ? 'Show fewer categories' : 'Show more categories'}
                </button>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

export function AnalyticalView(props: ViewProps) {
  if (props.view === 'Comparisons') return <Comparisons {...props} />;
  if (props.view === 'Connections flow') return <ConnectionsFlow {...props} />;
  return null;
}
