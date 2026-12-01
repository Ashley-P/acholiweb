import { useEffect, useState } from 'react';
import { readingPages, type ReadingPage } from './reading';
import history from './editorial/history.html?raw';
import culture from './editorial/culture.html?raw';
import why from './editorial/why.html?raw';
import directoryIntro from './editorial/directory-intro.html?raw';
import directorySources from './editorial/directory-sources.html?raw';
import directory from './editorial/directory.json';

const headings = ['Full name', 'Business or institution', 'Role and responsibilities', 'Time in role', 'Contact and office location', 'Sources'];
const total = directory.reduce((count, group) => count + group.entries.length, 0);

function Directory() {
  const [filter, setFilter] = useState('');
  const terms = filter.trim().toLowerCase().split(/\s+/);
  const groups = directory.map(group => ({
    ...group,
    entries: group.entries.filter(entry => terms.every(term => entry.search.toLowerCase().includes(term))),
  })).filter(group => group.entries.length);
  const count = groups.reduce((sum, group) => sum + group.entries.length, 0);
  return <>
    <div dangerouslySetInnerHTML={{ __html: directoryIntro }} />
    <div className="directory-controls">
      <label htmlFor="directory-filter">Filter the directory</label>
      <input id="directory-filter" type="search" value={filter} onChange={event => setFilter(event.target.value)} placeholder="Name, institution or role" />
      <p role="status">{count} of {total} entries</p>
    </div>
    {count > 0 ?
      <div className="editorial-tbl-wrap directory-table" tabIndex={0} role="region" aria-label="Prominent Acholi directory">
        <table>
          <thead><tr><th scope="col">#</th>{headings.map(heading => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
          {groups.map(group => <tbody key={group.title}>
            <tr><th className="directory-group" colSpan={headings.length + 1} scope="rowgroup">{group.title}</th></tr>
            {group.entries.map(entry => <tr key={entry.number}>
              <td>{entry.number}</td>
              <th scope="row" dangerouslySetInnerHTML={{ __html: entry.cells[0] }} />
              {entry.cells.slice(1).map((cell, index) => <td key={headings[index + 1]} dangerouslySetInnerHTML={{ __html: cell }} />)}
            </tr>)}
          </tbody>)}
        </table>
      </div> : <p className="empty">No entries match your search.</p>}
    <div dangerouslySetInnerHTML={{ __html: directorySources }} />
  </>;
}

const articles = { history, culture, why };

// These fragments are checked-in editorial copy from the approved v5.0 reference.
// They contain no runtime data, scripts, event handlers, or third-party embeds.
export default function Editorial({ page, onOverview, publicDemo }: { publicDemo?: boolean; page: ReadingPage; onOverview: () => void }) {
  useEffect(() => {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    target?.focus({ preventScroll: true });
    target?.scrollIntoView();
  }, [page]);
  return <article className="editorial-article">
    <button className="text-button editorial-back" onClick={onOverview}>← Back to Overview</button>
    <h1>{readingPages[page]}</h1>
    {page === 'directory' ? <Directory /> : page === 'about' ?
      <>
        <p className="editorial-lede">GoAcholi256 is a local training demo for exploring family links, skills and businesses.</p>
        <h2>Synthetic training registries</h2>
        <p>Scenario, Population and Extended family contain invented people and businesses. Their counts describe the selected registry and cannot be used as population estimates. {publicDemo ? 'This browser has its own copy of each dataset you open. Start over restores the selected dataset. Seven days without activity clears your visitor copies.' : 'Changes made in the demo are saved locally to the selected registry.'}</p>
        <h2>Identity and sharing</h2>
        <p>{publicDemo ? 'You start as Henry Otim. Create account lets you try an invented member in your private dataset. Use Demo identity to switch back to Henry.' : 'The demo identity selector changes which account you are reviewing as. It is a training control.'} Restricted fields follow the selected account’s access, including permissions from the person who controls a record. Use Requests to review access requests and manage information you have shared.</p>
        <h2>Editorial sources</h2>
        <p>The history, traditions and office-holder directory come from the v5.0 Acholiland Development Resources reference. They are reading material with their own references and sit outside the training registries.</p>
      </> : <div dangerouslySetInnerHTML={{ __html: articles[page] }} />}
  </article>;
}
