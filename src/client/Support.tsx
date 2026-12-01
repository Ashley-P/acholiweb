import { useState } from 'react';
import { releaseNotes } from './release-notes';
import { sectionLabels, type Section } from './types';
import { Modal } from './ui';

export type HelpTopic = Exclude<Section, 'admin' | 'credits' | 'whatsNew'>;

const guide: Record<HelpTopic, string[]> = {
  overview: [
    'Open My profile to explore your recorded family links.',
    'Select a residence, home area, skill or business sector in a chart to browse matching records.',
  ],
  profile: [
    'Use Edit person to update your details. Save when you are ready.',
    'Follow a family link or choose Add relationship to connect an existing person or create a new relative. A proposal may need the other person’s controller to agree.',
  ],
  people: [
    'Search by name or place and open a result to see the details your demo identity can view.',
    'Use Add person to create a shared record. Open a person’s family section to explore recorded relatives.',
  ],
  work: [
    'Choose Skills & professions or Businesses and search for a skill, name, sector or place.',
    'Open My saved work to see your professional profile and businesses. Turn on the demo subscription to add or edit them.',
  ],
  requests: [
    'Open For my decision to review requests and proposals that need your response.',
    'Use My outgoing requests to follow requests you sent. Open Shared access to review or revoke information you have shared.',
  ],
  visualisations: [
    'Use Community network to find a person, then follow recorded relatives in Family explorer. Choose a view to explore the same dataset another way.',
    'Search for a person or apply filters to explore the records your demo identity can view.',
  ],
};

export function HelpGuide({ initialTopic, onClose }: { initialTopic: HelpTopic; onClose: () => void }) {
  const [topic, setTopic] = useState(initialTopic);
  const title = sectionLabels[topic];
  return <Modal title="User guide" onClose={onClose} dirty={false}>
    <div className="support-dialog-body">
      <label>Guide topic
        <select value={topic} onChange={event => setTopic(event.target.value as HelpTopic)}>
          {(Object.keys(guide) as HelpTopic[]).map(id => <option key={id} value={id}>{sectionLabels[id]}</option>)}
        </select>
      </label>
      <section className="guide-topic" aria-label={title}>
        <h3>{title}</h3>
        <ol>{guide[topic].map(step => <li key={step}>{step}</li>)}</ol>
      </section>
    </div>
  </Modal>;
}

export function FeedbackDialog({ address, onClose }: { address?: string; onClose: () => void }) {
  const [message, setMessage] = useState('');
  const subject = encodeURIComponent('GoAcholi256 demo feedback');
  return <Modal title="Send feedback" onClose={onClose} dirty={false}>
    <div className="support-dialog-body">
      <p id="feedback-status">{address ? <>Your email app will open a draft addressed to <strong className="feedback-address">{address}</strong>.</> : 'The feedback address is pending. Email drafts will be available here once the owner adds an inbox.'}</p>
      <label>Your feedback<textarea rows={5} aria-describedby="feedback-status" maxLength={3000} value={message} onChange={event => setMessage(event.target.value)} /></label>
      <div className="feedback-actions">{address
        ? <a className="button primary" href={`mailto:${address}?subject=${subject}&body=${encodeURIComponent(message)}`}>Open email draft</a>
        : <button type="button" className="button primary" disabled>Open email draft</button>}</div>
    </div>
  </Modal>;
}

const releaseDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export function WhatsNew() {
  return <div className="page-content">
    <div className="page-heading"><h1>{sectionLabels.whatsNew}</h1></div>
    <div className="release-notes">
      {releaseNotes.map(({ version, date, summary }) => <article key={version} className="panel release-note">
        <header><h2>{version}</h2><time dateTime={date}>{releaseDate.format(new Date(date))}</time></header>
        <p>{summary}</p>
      </article>)}
    </div>
  </div>;
}

const ccBy = 'https://creativecommons.org/licenses/by/4.0/';

export function Credits() {
  return <div className="page-content credits-page">
    <div className="page-heading"><h1>{sectionLabels.credits}</h1></div>
    <section className="credits-section" aria-labelledby="credits-team-title">
      <h2 id="credits-team-title">Our team</h2>
      <p>Team credits will be added here.</p>
    </section>
    <section className="credits-section" aria-labelledby="credits-sources-title">
      <h2 id="credits-sources-title">Sources</h2>
      <div className="credits-sources">
        <section className="panel">
          <h3>Earth imagery</h3>
          <p><a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/">Blue Marble: Next Generation</a> by Reto Stöckli for NASA Earth Observatory supplies the August 2004 terrain imagery. GoAcholi256 resampled it into map tiles.</p>
          <p><a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/">Credits and source limitations</a> · <a href="https://www.nasa.gov/nasa-brand-center/images-and-media/">NASA media guidelines</a></p>
        </section>
        <section className="panel">
          <h3>World geography</h3>
          <p><a href="https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2/geojson">Natural Earth Vector 5.1.2</a> supplies Admin 0 Countries at 1:50m and 1:110m, plus Lakes, <a href="https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_10m_rivers_lake_centerlines.geojson">Rivers and Lake Centerlines</a>, and Populated Places at 1:10m. GoAcholi256 selected and simplified the included data.</p>
          <p><a href="https://www.naturalearthdata.com/about/disputed-boundaries-policy/">Boundary conventions</a> · <a href="https://www.naturalearthdata.com/about/terms-of-use/">Public domain terms</a></p>
        </section>
        <section className="panel">
          <h3>Uganda place references</h3>
          <p><a href="https://www.geonames.org/">GeoNames</a> supplies place records from its <a href="https://download.geonames.org/export/dump/UG.zip">Uganda extract</a>. GoAcholi256 selected entries and adjusted labels and coordinate precision.</p>
          <p><a href="https://download.geonames.org/export/dump/readme.txt">Data fields and licence</a> · <a href={ccBy}>CC BY 4.0</a></p>
        </section>
        <section className="panel">
          <h3>Northern Uganda boundaries</h3>
          <p><a href="https://github.com/kakandemanwell/uganda">uganda-locale</a> processed data from the Uganda Bureau of Statistics (NPHC 2024) and Electoral Commission (2025). <a href="https://opendata.ssmusoke.dev/public/datasets/administrative-boundaries">Uganda Open Data</a> distributes the boundaries. GoAcholi256 selected and simplified the included outlines.</p>
          <p><a href="https://opendata.ssmusoke.dev/download/administrative-boundaries/districts.geojson">Districts download</a> · <a href={ccBy}>CC BY 4.0</a></p>
        </section>
      </div>
    </section>
  </div>;
}
