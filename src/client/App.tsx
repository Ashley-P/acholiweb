import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent } from 'react';
import { APP_VERSION, type Bootstrap, type FamilyConnection } from '../shared/contracts';
import type { Inbox } from '../shared/consent-contracts';
import type { RegistryId, RegistrySelection } from '../shared/registry-contracts';
import { adoptRegistrySelection, fetchRegistrySelection, getRegistrySelection, RequestError, request, selectRegistry, useRegistrySelection, useResource } from './api';
import { Avatar, Badge, Modal, State } from './ui';
import { Visualisations } from './visualisations/Visualisations';
import { emptyFilters, freshExploration } from './visualisations/workspace';
import { Overview } from './Overview';
import { readingAtLocation, readingHref, readingPages, type ReadingPage } from './reading';
import { applyTheme, setThemePreference, storedTheme, type Theme } from './theme';
import { People, Profile } from './People';
import { Work } from './Work';
import { Requests } from './Requests';
import { Editors } from './Editors';
import { RegistryControls } from './RegistryControls';
import { Credits, FeedbackDialog, HelpGuide, WhatsNew, type HelpTopic } from './Support';
import { sectionLabels, type Editor, type PageProps, type PlaceFacet, type Section, type WorkFacet } from './types';

const Editorial = lazy(() => import('./Editorial'));

const readingNavigation = [
  { id: 'history', label: 'History', symbol: '◷' },
  { id: 'culture', label: 'Culture', symbol: '◇' },
  { id: 'directory', label: 'Prominent people', symbol: '✧' },
] as const;

const navigation: { id: Exclude<Section, 'credits' | 'whatsNew'>; symbol: string }[] = [
  { id: 'overview', symbol: '◈' },
  { id: 'profile', symbol: '◉' },
  { id: 'people', symbol: '♧' },
  { id: 'work', symbol: '▦' },
  { id: 'visualisations', symbol: '✧' },
  { id: 'requests', symbol: '◇' },
  { id: 'admin', symbol: '⚙' },
];

function initialActor() {
  try { return localStorage.getItem('acholiweb.actor') || 'a-review'; } catch { return 'a-review'; }
}

export function App() {
  const [reviewActor, setActor] = useState(initialActor);
  const [visitorActor, setVisitorActor] = useState(() => {
    try { return sessionStorage.getItem('goacholi256.demo-actor') || ''; } catch { return ''; }
  });
  const [revision, setRevision] = useState(0);
  const registryChanges = useRef<BroadcastChannel>(null);
  const [section, setSection] = useState<Section>('overview');
  const [reading, setReading] = useState(readingAtLocation);
  const [theme, setTheme] = useState<Theme>(() => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  const previousReading = useRef(reading);
  const [supportDialog, setSupportDialog] = useState<HelpTopic | 'feedback'>();
  const [exploration, setExploration] = useState(freshExploration);
  const [fromVisuals, setFromVisuals] = useState(false);
  const [revalidate, setRevalidate] = useState(false);
  const [personId, setPersonId] = useState<string>();
  const [query, setQuery] = useState('');
  const [placeFacet, setPlaceFacet] = useState<PlaceFacet>();
  const [workQuery, setWorkQuery] = useState('');
  const [workFacet, setWorkFacet] = useState<WorkFacet>();
  const [editor, setEditor] = useState<Editor>();
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [registryError, setRegistryError] = useState('');
  const [switchingRegistry, setSwitchingRegistry] = useState(false);
  const registrySelection = useRegistrySelection();
  const publicDemo = registrySelection?.publicDemo;
  const renderEpoch = registrySelection?.epoch;
  const visitorActorPrefix = renderEpoch + ':';
  const rememberedVisitor = visitorActor.startsWith(visitorActorPrefix) ? visitorActor.slice(visitorActorPrefix.length) : '';
  const actor = publicDemo ? rememberedVisitor || 'a-review' : reviewActor;
  const [sessionExpired, setSessionExpired] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tour, setTour] = useState(false);
  const [welcome, setWelcome] = useState(() => {
    try { return !localStorage.getItem('goacholi256.tour-choice'); } catch { return true; }
  });
  function dismissWelcome(choice: 'start' | 'skip') {
    setWelcome(false);
    try { localStorage.setItem('goacholi256.tour-choice', choice); } catch { /* Available for this visit. */ }
  }
  function startTour() {
    if (!guard()) return;
    if (publicDemo && actor !== 'a-review') rememberActor('a-review');
    dismissWelcome('start');
    changeReading();
    setMenuOpen(false);
    setFromVisuals(false);
    setExploration({ ...freshExploration(), view: 'Community network' });
    setTour(true);
    setSection('visualisations');
    window.scrollTo(0, 0);
  }
  const resource = useResource<Bootstrap>(actor, '/bootstrap', revision, Boolean(registrySelection));
  const inbox = useResource<Inbox>(actor, '/inbox', revision, Boolean(registrySelection));
  const pendingCount = inbox.data?.pendingCount || 0;
  const bootstrap = resource.data;
  const showVisitorIdentity = bootstrap ? (bootstrap.demoAccounts?.length ?? 0) > 1 : Boolean(rememberedVisitor);
  const currentContext = () => getRegistrySelection()?.epoch === renderEpoch;
  const activeRegistry = registrySelection?.registries.find(item => item.id === registrySelection.activeId);

  function acceptSelection(next: RegistrySelection) {
    const previous = getRegistrySelection();
    if (!adoptRegistrySelection(next)) return;
    if (next.publicDemo) setExploration({ ...freshExploration(), view: 'Community network' });
    if (!previous) return;
    setMenuOpen(false); setTour(false);
    if (!next.publicDemo) setExploration(freshExploration());
    setFromVisuals(false); setRevalidate(false);
    // A committed switch bypasses the ordinary draft-discard confirmation.
    if (readingAtLocation()) history.replaceState(null, '', readingHref());
    setReading(undefined);
    setEditor(undefined); setDirty(false); setBusy(false); setSection('overview');
    setPersonId(undefined); setQuery(''); setPlaceFacet(undefined);
    setWorkQuery(''); setWorkFacet(undefined); setNotice(''); setActionError('');
    setRevision(value => value + 1);
  }

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel('acholiweb.registry-changes');
    registryChanges.current = channel;
    channel.onmessage = ({ data }) => {
      if (typeof data === 'string' && data === getRegistrySelection()?.epoch) setRevision(value => value + 1);
    };
    return () => { registryChanges.current = null; channel.close(); };
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    let pending = false;
    let lastActivity = 0;
    let expired = false;
    let queuedActivity = false;
    async function refresh(passive = false) {
      if (pending || abort.signal.aborted) return;
      pending = true;
      try {
        const next = await fetchRegistrySelection(abort.signal, passive);
        if (!abort.signal.aborted) { acceptSelection(next); setRegistryError(''); setSessionExpired(false); expired = false; }
      } catch (error) {
        if (abort.signal.aborted) return;
        if (passive && error instanceof RequestError && error.status === 410) {
          expired = true;
          queuedActivity = false;
          setEditor(undefined); setDirty(false); setBusy(false);
          setSupportDialog(undefined); setTour(false); setMenuOpen(false);
          setSessionExpired(true);
        } else setRegistryError(error instanceof Error ? error.message : 'Unable to load registries.');
      } finally {
        pending = false;
        if (queuedActivity && !abort.signal.aborted) {
          queuedActivity = false;
          void refresh();
        }
      }
    }
    function activity() {
      if (!getRegistrySelection()?.publicDemo || expired) return;
      if (Date.now() - lastActivity < 30000) return;
      lastActivity = Date.now();
      if (pending) queuedActivity = true;
      else void refresh();
    }
    void refresh();
    const timer = setInterval(() => { void refresh(true); }, 1000);
    const events = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;
    for (const event of events) window.addEventListener(event, activity, { passive: true, capture: true });
    return () => {
      clearInterval(timer); abort.abort();
      for (const event of events) window.removeEventListener(event, activity, true);
    };
  }, []);

  useEffect(() => {
    if (resource.errorStatus === 401 && actor !== 'a-review') {
      setExploration(previous => ({...previous, settings:{}, inspection:undefined, carried:undefined, recordedRoute:undefined, paused:true}));
      setRevalidate(true); setFromVisuals(false); rememberActor('a-review');
    }
  }, [resource.errorStatus, actor]);

  async function switchRegistry(id: RegistryId) {
    if (busy || switchingRegistry || id === registrySelection?.activeId) return;
    setSwitchingRegistry(true); setRegistryError('');
    try { acceptSelection(await selectRegistry(actor, id)); }
    catch (error) { setRegistryError(error instanceof Error ? error.message : 'Unable to switch registries.'); }
    finally { setSwitchingRegistry(false); }
  }

  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  function guard() {
    if (!currentContext() || busy || switchingRegistry || (dirty && !window.confirm('Discard unsaved changes?'))) return false;
    setEditor(undefined); setDirty(false); return true;
  }
  function changeReading(next?: ReadingPage) {
    if (reading === next) return;
    history.pushState(null, '', readingHref(next));
    setReading(next);
  }

  function readLink(page: ReadingPage) {
    return {
      href: readingHref(page),
      onClick: (event: MouseEvent<HTMLAnchorElement>) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (guard()) { setMenuOpen(false); setTour(false); changeReading(page); }
      },
    };
  }

  useEffect(() => {
    function followHistory() {
      const next = readingAtLocation();
      if (next === reading) return;
      if (guard()) setReading(next);
      else history.pushState(null, '', readingHref(reading));
    }
    window.addEventListener('popstate', followHistory);
    return () => window.removeEventListener('popstate', followHistory);
  });

  useEffect(() => {
    document.title = reading ? readingPages[reading] + ' · GoAcholi256' : 'GoAcholi256 · People, family & opportunity';
    if (previousReading.current !== reading) {
      document.getElementById('main')?.focus({ preventScroll: true });
      if (!reading || !location.hash) window.scrollTo(0, 0);
    }
    previousReading.current = reading;
  }, [reading]);

  useEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    function updateTheme() {
      const next = storedTheme() ?? (system.matches ? 'dark' : 'light');
      applyTheme(next); setTheme(next);
    }
    updateTheme();
    system.addEventListener('change', updateTheme);
    return () => system.removeEventListener('change', updateTheme);
  }, []);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setThemePreference(next); applyTheme(next); setTheme(next);
  }

  function navigate(next: Section, focusMain = false) {
    if (!guard()) return;
    changeReading();
    setMenuOpen(false); setTour(false);
    setFromVisuals(false); setSection(next); setPersonId(undefined); setActionError('');
    if (focusMain || menuOpen) document.getElementById('main')?.focus({ preventScroll: true });
    if (publicDemo) window.scrollTo(0, 0);
  }
  function switchActor(next: string) {
    if (next === actor || !guard()) return;
    setFromVisuals(false); setRevalidate(true); setTour(false);
    setExploration(previous => ({...previous, settings:{}, inspection:undefined, carried:undefined, recordedRoute:undefined, paused:true}));
    rememberActor(next); setPersonId(undefined); setSection(current => current === 'profile' || current === 'visualisations' ? current : 'overview'); setActionError('');
  }
  function rememberActor(next: string) {
    if (publicDemo) {
      const value = visitorActorPrefix + next;
      setVisitorActor(value);
      try { sessionStorage.setItem('goacholi256.demo-actor', value); } catch { /* This tab can continue without persistence. */ }
    } else {
      setActor(next);
      try { localStorage.setItem('acholiweb.actor', next); } catch { /* This tab can continue without persistence. */ }
    }
  }
  function changed(message = 'Changes saved.') {
    if (!currentContext()) return;
    setRevision(value => value + 1);
    setNotice(message);
    if (renderEpoch) registryChanges.current?.postMessage(renderEpoch);
  }
  async function editorSaved() {
    if (!currentContext()) return;
    setEditor(undefined); setDirty(false);
    if (editor?.kind === 'reset' && publicDemo) {
      try { acceptSelection(await fetchRegistrySelection()); setNotice('Your dataset has been restored.'); }
      catch { setRegistryError('Your reset was saved. Refresh to load the restored dataset.'); }
    } else changed();
  }
  function accountCreated(next: string) {
    if (!currentContext()) return;
    changeReading();
    setEditor(undefined); setDirty(false); setTour(false); setFromVisuals(false);
    setExploration(publicDemo ? { ...freshExploration(), view: 'Community network' } : freshExploration());
    rememberActor(next); setPersonId(undefined); setSection('overview');
    changed('Account created. You are now reviewing as the new member.');
  }
  function openPerson(id: string) {
    if (!guard()) return;
    if (section === 'visualisations') setFromVisuals(true);
    const ownProfile = id === bootstrap?.actor.personId;
    setPersonId(ownProfile ? undefined : id);
    setSection(ownProfile ? 'profile' : 'people');
  }
  function openRecordedRoute(path: FamilyConnection['path']) {
    const root = path[0]?.id;
    const destination = path.at(-1)?.id;
    if (!publicDemo || !root || root !== bootstrap?.henryPersonId || !destination
      || destination === root || destination !== personId || !guard()) return;
    changeReading();
    setMenuOpen(false); setTour(false); setFromVisuals(false);
    setSection('visualisations'); setPersonId(undefined); setActionError('');
    document.getElementById('main')?.focus({ preventScroll: true });
    setExploration(previous => ({
      ...previous,
      view: 'Family explorer',
      selectedId: destination,
      filters: emptyFilters,
      inspection: undefined,
      carried: previous.carried?.mode === 'only' ? undefined : previous.carried,
      recordedRoute: path.map(({ id, via }) => ({ id, via })),
      settings: {
        ...previous.settings,
        'Family explorer': {
          ...previous.settings['Family explorer'],
          focus: root,
          familyPath: '',
          treeZoom: '',
        },
      },
    }));
    window.scrollTo(0, 0);
  }
  const helpTopic = reading ? 'overview' : section === 'admin' || section === 'credits' || section === 'whatsNew' ? undefined : section;
  const supportPage = section === 'whatsNew' ? <WhatsNew /> : section === 'credits' ? <Credits /> : undefined;
  const inlinePerson = editor?.kind === 'person' ? editor.person : undefined;
  const pageProps: PageProps | undefined = bootstrap ? {
    actor, revision, bootstrap, openPerson, changed,
    edit: next => { if (guard()) { setEditor(next); setActionError(''); } },
    inlineEdit: inlinePerson ? {
      personId: inlinePerson.id, dirty, busy,
      onDirty: () => { if (currentContext()) setDirty(true); }, onBusy: value => { if (currentContext()) setBusy(value); },
      onCancel: () => { if (currentContext() && !busy) { setEditor(undefined); setDirty(false); } },
      onSaved: () => { if (currentContext()) { setEditor(undefined); setDirty(false); changed(); } },
    } : undefined,
  } : undefined;

  async function toggleSubscription() {
    if (!bootstrap || !guard()) return;
    setBusy(true); setActionError('');
    try { await request(actor, `/accounts/${actor}/subscription`, 'PATCH', { subscriber: !bootstrap.actor.subscriber }); changed('Demo subscription updated. Your saved records remain available.'); }
    catch (error) { if (currentContext()) setActionError(error instanceof Error ? error.message : 'Unable to update subscription.'); }
    finally { if (currentContext()) setBusy(false); }
  }

  const immersive = !reading && section === 'visualisations';
  return <div className={`app-shell${immersive ? ' immersive-app' : ''}${publicDemo ? ' visitor-app' : ''}`}>
    <a className="skip-link" href="#main">Skip to content</a>
    <aside className="rail">
      <div className="rail-brand-row">
      <a className="brand" href={readingHref()} onClick={event => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); navigate('overview'); }}>
        <img className="brand-flag" src="/acholi-elephant.png" alt="" width="286" height="216" /><span>GoAcholi256</span>
      </a>
      {publicDemo && <button className="menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="site-navigation" onClick={() => setMenuOpen(value => !value)}>{menuOpen ? 'Close menu' : 'Menu'}</button>}
      </div>
      <div id="site-navigation" className={menuOpen ? 'site-navigation open' : 'site-navigation'}>
      <div className="rail-caption">EXPLORE YOUR COMMUNITY</div>
      <nav aria-label="Main navigation">
        {navigation.filter(item => item.id !== 'admin' || bootstrap?.actor.admin).map(({ id, symbol }) => {
          const pending = id === 'requests' && pendingCount > 0;
          return <button key={id} disabled={switchingRegistry} className={`nav-link${pending ? ' has-requests' : ''}`}
            aria-label={sectionLabels[id]} aria-describedby={pending ? 'pending-requests-count' : undefined}
            aria-current={!reading && section === id ? 'page' : undefined} onClick={() => navigate(id)}>
            <span aria-hidden="true">{symbol}</span>{sectionLabels[id]}
            {pending && <b id="pending-requests-count" className="request-count" aria-label={`${pendingCount} items awaiting your action`}>{pendingCount}</b>}
            {!reading && section === id && <i aria-hidden="true" />}
          </button>;
        })}
      </nav>
      <nav className="reading-nav" aria-label="Discover Acholiland">
        <div className="rail-caption">Discover Acholiland</div>
        {readingNavigation.map(({ id, label, symbol }) =>
          <a className="nav-link" key={id} {...readLink(id)} aria-current={reading === id ? 'page' : undefined}>
            <span aria-hidden="true">{symbol}</span>{label}
          </a>)}
      </nav>
      <div className="rail-bottom">
        {publicDemo && <div className="rail-visitor-actions">
          <button type="button" disabled={busy || switchingRegistry} onClick={startTour}>Replay tour</button>
          <button type="button" disabled={busy || switchingRegistry} onClick={() => { if (guard()) { setMenuOpen(false); setEditor({ kind: 'reset' }); } }}>Start over</button>
        </div>}
        <nav className="rail-support" aria-label="Support">
          {publicDemo && <p className="demo-counter"><strong>12,864</strong> views <small>Demo data</small></p>}
          <button type="button" aria-current={!reading && section === 'whatsNew' ? 'page' : undefined} onClick={() => navigate('whatsNew')}>{sectionLabels.whatsNew}</button>
          <div className="rail-support-links">
            <button type="button" aria-current={!reading && section === 'credits' ? 'page' : undefined} onClick={() => navigate('credits')}>{sectionLabels.credits}</button>
            <button type="button" aria-haspopup="dialog" onClick={() => setSupportDialog('feedback')}>Send feedback</button>
          </div>
        </nav>
        <div className="rail-demo-meta"><span className="local-dot" /> Local demonstration<br /><small>PROTOTYPE {bootstrap?.version || APP_VERSION}</small></div>
      </div>
      </div>
    </aside>
    <div className="workspace">
      <div className="training-banner">
        <strong>Training</strong>
        <Badge tone="gold">Synthetic data</Badge>
        {helpTopic && <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => setSupportDialog(helpTopic)}>Help</button>}
        <button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>{theme === 'dark' ? '☀' : '☾'}</button>
      </div>
      <div className="site-demo-notice" role="note">
        <p>This is currently a DEMONSTRATION ONLY website. ALL MEMBER DATA ARE AI GENERATED DATA for illustration only.</p>
        <p>This website will change to a full production-enabled website where Acholi people will be able to register their details. A date will be provided for that event.</p>
      </div>
      <header className="topbar">
        <div className="breadcrumb"><span className="breadcrumb-parent">Community registry <span aria-hidden="true">/</span></span><strong>{reading ? readingPages[reading] : sectionLabels[section]}</strong></div>
      </header>
      <div className="identity-bar">
        {immersive && <div id="scene-navigation" />}
        <RegistryControls selection={registrySelection} accounts={bootstrap?.accounts} busy={busy} switching={switchingRegistry} onSelect={id => { void switchRegistry(id); }} />
        {publicDemo ? (showVisitorIdentity
          ? <label className="actor-label"><span className="sr-only">Demo identity</span>
              <select aria-label="Demo identity" value={actor} disabled={!bootstrap || busy || switchingRegistry} onChange={event => switchActor(event.target.value)}>
                {bootstrap?.demoAccounts?.map(account => <option key={account.id} value={account.id}>{account.label}</option>)
                  ?? <option value={actor}>Loading demo identity…</option>}
              </select>
            </label>
          : <strong className="visitor-persona">{bootstrap?.actor.label || 'Henry Otim'}</strong>
        ) : registrySelection && <><span className="identity-caption">REVIEWING AS</span>{bootstrap && <Avatar name={bootstrap.actor.label} small />}<label className="actor-label"><span className="sr-only">Demo identity</span><select aria-label="Demo identity" value={actor} disabled={busy || switchingRegistry} onChange={event => switchActor(event.target.value)}>{bootstrap ? <>{bootstrap.accounts.filter(account => account.scenario).length > 0 && <optgroup label="Curated review scenarios">{bootstrap.accounts.filter(account => account.scenario).map(account => <option key={account.id} value={account.id}>{account.label} — {account.scenario}</option>)}</optgroup>}<optgroup label="Other member accounts">{bootstrap.accounts.filter(account => !account.scenario).map(account => <option key={account.id} value={account.id}>{account.label}</option>)}</optgroup></> : <option value={actor}>Loading demo identity…</option>}</select></label></>}
        {bootstrap && <><button className={`subscription-switch ${bootstrap.actor.subscriber ? 'on' : ''}`} disabled={busy || switchingRegistry} onClick={toggleSubscription} aria-label={bootstrap.actor.subscriber ? 'Turn demo subscription off' : 'Turn demo subscription on'}><span aria-hidden="true">●</span> {bootstrap.actor.subscriber ? 'Subscriber' : 'Free member'} <small>demo</small></button>
          <button className="text-button" disabled={busy || switchingRegistry} onClick={() => pageProps?.edit({ kind: 'account' })}>Create account <span aria-hidden="true">↗</span></button>
        </>}
      </div>
      <main id="main" tabIndex={-1}>
        {actionError && <p className="error" role="alert">{actionError}</p>}
        {registrySelection && registryError && <p className="error" role="alert">{registryError}</p>}
        {resource.error && !publicDemo && <p className="help-text">If a reset removed this demo account, <button className="text-button" onClick={() => switchActor('a-review')}>return to the original review identity</button>.</p>}
        {reading ? <Suspense fallback={<div className="state" role="status">Loading article…</div>}>
          <Editorial publicDemo={publicDemo} key={reading} page={reading} onOverview={() => navigate('overview')} />
        </Suspense> : supportPage ?? <State loading={registrySelection ? resource.loading : !registryError} error={registrySelection ? resource.error : registryError}>
          {bootstrap && pageProps && <div key={`${renderEpoch}:${actor}`} className="page-content" inert={switchingRegistry ? true : undefined}>
            {section === 'overview' && <Overview startTour={startTour} {...pageProps} switchActor={switchActor} openSection={next => navigate(next, true)} readLink={readLink} browsePlace={(field, value) => { navigate('people'); setQuery(''); setPlaceFacet({ field, value }); }} browseWork={(field, value) => { navigate('work'); setWorkQuery(''); setWorkFacet({ field, value }); }} />}
            {section === 'visualisations' && <Visualisations visitorPersonId={publicDemo ? bootstrap.actor.personId : undefined} henryPersonId={bootstrap.henryPersonId} tour={tour} endTour={() => setTour(false)} {...pageProps} exploration={exploration} update={setExploration} revalidate={revalidate} validated={()=>setRevalidate(false)} />}
            {section === 'profile' && <Profile {...pageProps} personId={bootstrap.actor.personId} backLabel={fromVisuals ? 'Back to Visualisations' : undefined} back={() => navigate(fromVisuals ? 'visualisations' : 'people')} />}
            {section === 'people' && <People {...pageProps} personId={personId} openRoute={openRecordedRoute} query={query} setQuery={setQuery} facet={placeFacet} clearFacet={() => setPlaceFacet(undefined)} backLabel={fromVisuals ? 'Back to Visualisations' : undefined} back={() => { if (fromVisuals) navigate('visualisations'); else if (guard()) setPersonId(undefined); }} />}
            {section === 'work' && <Work {...pageProps} query={workQuery} setQuery={setWorkQuery} facet={workFacet} clearFacet={() => setWorkFacet(undefined)} />}
            {section === 'requests' && <Requests {...pageProps} />}
            {section === 'admin' && <><div className="page-heading"><div><span className="eyebrow">DEMO TOOLS</span><h1>Demo administration</h1><p>Review records, reassign stewardship, or restore the original baseline.</p></div></div><div className="two-columns"><section className="panel"><h2>Record stewardship</h2><p>Open a person without an account from the directory to assign their record steward. Account holders control their own records.</p><button className="button secondary" onClick={() => navigate('people')}>Browse people</button></section><section className="panel danger-panel"><h2>Restore {activeRegistry?.label || 'the active registry'}</h2><p>Reset removes all experimental changes, new accounts, requests and grants. The complete baseline for {activeRegistry?.label || 'the active registry'} is restored. The other registry is unchanged.</p><p className="help-text">Baseline version {activeRegistry?.baselineVersion ?? bootstrap.baselineVersion} · {activeRegistry?.baselinePeople.toLocaleString()} people</p><button className="button danger" onClick={() => pageProps.edit({ kind: 'reset' })}>Reset demo</button></section></div></>}
          </div>}
        </State>}
        <footer className="page-footer"><span>GoAcholi256 · Local demonstration</span><a {...readLink('about')} aria-current={reading === 'about' ? 'page' : undefined}>About this demo</a></footer>
      </main>
    </div>
    <div className="toast" role="status" aria-live="polite">{notice && <span><span aria-hidden="true">✓</span> {notice}</span>}</div>
    {sessionExpired && <Modal title="Your demo has expired" dirty={false} onClose={() => location.reload()}>
      <div className="visitor-welcome"><p>Seven days have passed without activity. Return to a fresh Scenario as Henry Otim.</p>
        <button className="button primary" onClick={() => location.reload()}>Continue demo</button>
      </div>
    </Modal>}
    {!sessionExpired && publicDemo && welcome && bootstrap && <Modal title="Welcome to GoAcholi256" dirty={false} onClose={() => dismissWelcome('skip')}>
      <div className="visitor-welcome"><Avatar name="Henry Otim" />
        <h3>Meet Henry Otim</h3>
        <p>Explore as Henry. Find him in the community network, meet a relative, and follow the records that connect them.</p>
        <p>Your changes belong to this browser. You can start over in any dataset.</p>
        <div className="button-row"><button className="button primary" onClick={startTour}>Start tour</button>
          <button className="button secondary" onClick={() => dismissWelcome('skip')}>Skip for now</button></div>
      </div>
    </Modal>}
    {supportDialog === 'feedback' && <FeedbackDialog address={bootstrap?.feedbackAddress} onClose={() => setSupportDialog(undefined)} />}
    {supportDialog && supportDialog !== 'feedback' && <HelpGuide initialTopic={supportDialog} onClose={() => setSupportDialog(undefined)} />}
    {editor && !inlinePerson && bootstrap && pageProps && <Editors resetBaselineVersion={activeRegistry?.baselineVersion} key={`${renderEpoch}:${actor}-${editor.kind}-${'person' in editor ? editor.person?.id || 'new' : 'business' in editor ? editor.business?.id || 'new' : ''}`} {...pageProps} editor={editor} dirty={dirty} busy={busy} onDirty={() => { if (currentContext()) setDirty(true); }} onBusy={value => { if (currentContext()) setBusy(value); }} close={() => { if (currentContext()) { setEditor(undefined); setDirty(false); } }} saved={() => { void editorSaved(); }} switchActor={accountCreated} />}
  </div>;
}
