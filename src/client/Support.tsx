import { useState } from 'react';
import type { Section } from './types';
import { Modal } from './ui';

export type HelpTopic = Exclude<Section, 'admin' | 'credits'>;

const guide: Record<HelpTopic, { title: string; steps: string[] }> = {
  overview: {
    title: 'Overview',
    steps: [
      'Choose Explore my family to open your current demo profile and follow family links.',
      'Select a residence, home area, skill or business sector in a chart to browse matching records.',
    ],
  },
  profile: {
    title: 'My profile',
    steps: [
      'Use Edit person to update your details. Save when you are ready.',
      'Follow a family link or choose Add relationship to connect an existing person or create a new relative. A proposal may need the other person’s controller to agree.',
    ],
  },
  people: {
    title: 'People & families',
    steps: [
      'Search by name or place and open a result to see the details your demo identity can view.',
      'Use Add person to create a shared record. Open a person’s family section to explore recorded relatives.',
    ],
  },
  work: {
    title: 'Skills & businesses',
    steps: [
      'Choose Skills & professions or Businesses and search for a skill, name, sector or place.',
      'Open My saved work to see your professional profile and businesses. Turn on the demo subscription to add or edit them.',
    ],
  },
  requests: {
    title: 'Requests',
    steps: [
      'Open For my decision to review requests and proposals that need your response.',
      'Use My outgoing requests to follow requests you sent. Open Shared access to review or revoke information you have shared.',
    ],
  },
  visualisations: {
    title: 'Visualisations',
    steps: [
      'Start with the globe or galaxy, or choose another available view. On desktop, use More views for the full list.',
      'Search for a person or apply filters to explore the records your demo identity can view.',
    ],
  },
};

export function HelpGuide({ initialTopic, onClose }: { initialTopic: HelpTopic; onClose: () => void }) {
  const [topic, setTopic] = useState(initialTopic);
  const { title, steps } = guide[topic];
  return <Modal title="User guide" onClose={onClose} dirty={false}>
    <div className="support-dialog-body">
      <label>Guide topic
        <select value={topic} onChange={event => setTopic(event.target.value as HelpTopic)}>
          {Object.entries(guide).map(([id, entry]) => <option key={id} value={id}>{entry.title}</option>)}
        </select>
      </label>
      <section className="guide-topic" aria-label={title}>
        <h3>{title}</h3>
        <ol>{steps.map(step => <li key={step}>{step}</li>)}</ol>
      </section>
    </div>
  </Modal>;
}

export function FeedbackDialog({ onClose }: { onClose: () => void }) {
  return <Modal title="Send feedback" onClose={onClose} dirty={false}>
    <div className="support-dialog-body">
      <label>Your feedback
        <textarea rows={5} aria-describedby="feedback-status" />
      </label>
      <div className="feedback-actions">
        <p id="feedback-status">Feedback sending isn’t set up yet.</p>
        <button type="button" className="button primary" disabled>Send</button>
      </div>
    </div>
  </Modal>;
}

const ccBy = 'https://creativecommons.org/licenses/by/4.0/';

export function Credits() {
  return <div className="page-content credits-page">
    <div className="page-heading"><h1>Credits</h1></div>
    <div className="credits-sources">
      <section className="panel">
        <h2>Earth imagery</h2>
        <p><a href="https://science.nasa.gov/earth-observatory/blue-marble-next-generation/base-topography/">Blue Marble: Next Generation</a> by NASA Earth Observatory and Reto Stöckli supplies the terrain imagery. AcholiWeb resampled it into map tiles. <a href="https://www.nasa.gov/nasa-brand-center/images-and-media/">NASA media guidelines</a>.</p>
      </section>
      <section className="panel">
        <h2>World geography</h2>
        <p><a href="https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2/geojson">Natural Earth Vector 5.1.2</a> supplies national boundaries, water features and settlement reference points. AcholiWeb selected and simplified the included data. <a href="https://www.naturalearthdata.com/about/terms-of-use/">Public domain terms</a>.</p>
      </section>
      <section className="panel">
        <h2>Uganda place references</h2>
        <p><a href="https://www.geonames.org/">GeoNames</a> supplies place records from its <a href="https://download.geonames.org/export/dump/UG.zip">Uganda extract</a>. AcholiWeb selected entries and adjusted labels and coordinate precision. <a href={ccBy}>CC BY 4.0</a>.</p>
      </section>
      <section className="panel">
        <h2>Northern Uganda boundaries</h2>
        <p><a href="https://github.com/kakandemanwell/uganda">uganda-locale</a> processed data from the Uganda Bureau of Statistics (NPHC 2024) and Electoral Commission (2025). <a href="https://opendata.ssmusoke.dev/public/datasets/administrative-boundaries">Uganda Open Data</a> distributes the boundaries. AcholiWeb selected and simplified the included outlines. <a href={ccBy}>CC BY 4.0</a>.</p>
      </section>
    </div>
  </div>;
}
