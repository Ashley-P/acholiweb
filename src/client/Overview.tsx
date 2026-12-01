import type { ComponentProps } from 'react';
import type { Insights } from '../shared/contracts';
import { useResource } from './api';
import { Badge, State } from './ui';
import { sectionLabels, type PageProps, type Section } from './types';
import { readingPages, type ReadingPage } from './reading';

const registryTools = [
  { id: 'people', symbol: '♧', description: 'Find people and follow recorded family links.' },
  { id: 'work', symbol: '▦', description: 'Discover skills, professions and businesses.' },
  { id: 'visualisations', symbol: '✧', description: 'Explore maps, family trees and networks.' },
  { id: 'requests', symbol: '◇', description: 'Review requests, proposals and shared access.' },
] as const;

const readingTopics = [
  { id: 'history', symbol: '◷', description: 'Read about Acholiland, the wider Luo family and the historical timeline.' },
  { id: 'culture', symbol: '◇', description: 'Explore dances, ceremonies, oral traditions and food.' },
  { id: 'directory', symbol: '✧', description: 'Browse documented office-holders and leaders by name, institution or role.' },
] as const;

type OverviewProps = PageProps & {
  startTour: () => void;
  switchActor: (actor: string) => void;
  openSection: (section: Section) => void;
  readLink: (page: ReadingPage) => Pick<ComponentProps<'a'>, 'href' | 'onClick'>;
  browsePlace: (field: 'residence' | 'homeArea', place: string) => void;
  browseWork: (field: 'skill' | 'category', query: string) => void;
};

function OverviewLinkLabel({ symbol, name, description }: { symbol: string; name: string; description: string }) {
  return <>
    <span className="overview-symbol" aria-hidden="true">{symbol}</span>
    <span><strong>{name}</strong><small>{description}</small></span>
    <span className="overview-arrow" aria-hidden="true">→</span>
  </>;
}

function Bars({ title, subtitle, data, onSelect, color = '' }: { title: string; subtitle: string; data: { label: string; count: number }[]; onSelect: (value: string) => void; color?: string }) {
  const maximum = Math.max(1, ...data.map(row => row.count));
  return <section className={`panel chart-panel ${color}`}><div className="panel-heading"><div><h2>{title}</h2><p>{subtitle}</p></div><span className="chart-symbol" aria-hidden="true">▥</span></div>{data.length ? <ul className="bar-chart">{data.map(row => <li key={row.label}><button onClick={() => onSelect(row.label)} aria-label={`Explore ${row.label}, ${row.count}`}><span className="bar-label">{row.label || 'Not recorded'}</span><span className="bar-track"><span className="bar-fill" style={{ width: `${Math.max(1, row.count / maximum * 100)}%` }} /></span><b>{row.count}</b></button></li>)}</ul> : <p className="empty">No recorded data to show.</p>}</section>;
}

export function Overview({ bootstrap, actor, revision, openPerson, edit, startTour, switchActor, openSection, readLink, browsePlace, browseWork }: OverviewProps) {
  const insights = useResource<Insights>(actor, '/insights', revision);
  const { henryPersonId } = bootstrap;
  return <>
    <section className="overview-hero" aria-labelledby="overview-title">
      <h1 id="overview-title">Global Census of Acholiland Development Resources</h1>
      <div className="overview-intro">
        <p>Explore family connections, skills and businesses in Acholiland and across the diaspora.</p>
        <div className="overview-actions">
          <button className="button overview-primary" onClick={() => openSection('people')}>Explore people &amp; families <span aria-hidden="true">→</span></button>
          <a {...readLink('why')}>{readingPages.why}</a>
        </div>
      </div>
      <figure className="overview-flag"><img src="/acholi-elephant.png" width="286" height="216" alt="Black elephant on a white circle over brown, green and blue bands" /></figure>
    </section>
    <dl className="overview-stats" aria-label="Registry totals">
      <div><dt>People in the registry</dt><dd>{bootstrap.counts.people.toLocaleString()}</dd></div>
      <div><dt>Member accounts</dt><dd>{bootstrap.counts.accounts.toLocaleString()}</dd></div>
      <div><dt>Businesses</dt><dd>{bootstrap.counts.businesses.toLocaleString()}</dd></div>
    </dl>
    <div className="overview-columns">
      {bootstrap.publicDemo ? <section aria-labelledby="people-heading">
        <h2 id="people-heading">Explore people &amp; families</h2>
        <ul className="panel overview-links">
          <li><button className="overview-link" type="button" onClick={startTour}><OverviewLinkLabel symbol="✧" name="Take the guided tour" description="Find Henry in the network and follow a relative into the family tree." /></button></li>
          {henryPersonId && <li><button className="overview-link" type="button" onClick={() => openPerson(henryPersonId)}><OverviewLinkLabel symbol="◉" name="Henry’s profile" description="Meet the starting demo persona and explore his recorded family." /></button></li>}
          <li><button className="overview-link" type="button" onClick={() => openSection('people')}><OverviewLinkLabel symbol="♧" name="People directory" description="Search for a person or add a record to your dataset." /></button></li>
        </ul>
      </section> : <section aria-labelledby="registry-tools-heading">
        <h2 id="registry-tools-heading">Registry tools</h2>
        <ul className="panel overview-links">{registryTools.map(({ id, symbol, description }) =>
          <li key={id}><button className="overview-link" type="button" onClick={() => openSection(id)}>
            <OverviewLinkLabel symbol={symbol} name={sectionLabels[id]} description={description} />
          </button></li>
        )}</ul>
        <div className="overview-quick-actions">
          <button className="button secondary" type="button" onClick={() => edit({ kind: 'person' })}>Add person</button>
          <button className="text-button" type="button" onClick={() => openPerson(bootstrap.actor.personId)}>Explore my family</button>
        </div>
      </section>
      }
      <section aria-labelledby="discover-heading">
        <h2 id="discover-heading">Discover Acholiland</h2>
        <ul className="panel overview-links">{readingTopics.map(({ id, symbol, description }) =>
          <li key={id}><a className="overview-link" {...readLink(id)}>
            <OverviewLinkLabel symbol={symbol} name={readingPages[id]} description={description} />
          </a></li>
        )}</ul>
      </section>
    </div>
    <div className="section-heading"><div><span className="eyebrow">EXPLORE THE CONNECTIONS</span><h2>Where we live. Where we belong.</h2></div><Badge tone="muted">Synthetic demonstration data</Badge></div>
    <State loading={insights.loading} error={insights.error}>{insights.data && <><p className="chart-note">Counts reflect {insights.data.visiblePeople} identity-visible records for this account. {insights.data.hiddenPeople} protected identities are excluded from personal breakdowns. Select a row to explore.</p><div className="two-columns place-charts"><Bars title="Current residence" subtitle="Where people live today" data={insights.data.residences} onSelect={value => browsePlace('residence', value)} /><Bars title="Ancestral / home area" subtitle="Places people identify as home" data={insights.data.homeAreas} onSelect={value => browsePlace('homeArea', value)} color="gold-chart" /></div><div className="section-heading"><div><span className="eyebrow">KNOWLEDGE & ENTERPRISE</span><h2>What our community can do.</h2></div></div><div className="two-columns"><Bars title="Skills & professions" subtitle="A person may have several skills" data={insights.data.skills} onSelect={value => browseWork('skill', value)} /><Bars title="Business sectors" subtitle="Businesses grouped by their category" data={insights.data.businesses} onSelect={value => browseWork('category', value)} color="gold-chart" /></div></>}</State>
    {!bootstrap.publicDemo && <section className="review-section"><div className="section-heading"><div><span className="eyebrow">TRY A DIFFERENT PERSPECTIVE</span><h2>Ready-made review scenarios</h2></div></div><div className="scenario-grid">{bootstrap.accounts.filter(account => account.scenario).map(account => <button key={account.id} className={`scenario-card ${account.id === actor ? 'selected' : ''}`} onClick={() => switchActor(account.id)}><span className="scenario-symbol" aria-hidden="true">{account.admin ? '⚙' : '◇'}</span><span><strong>{account.label}</strong><small>{account.scenario}</small></span><span aria-hidden="true">↗</span></button>)}</div><p className="help-text">Demo switching changes the acting account. It does not authenticate the person using this computer.</p></section>}
  </>;
}
