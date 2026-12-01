import { useLayoutEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { layers, type Layer, type NetNode } from './arrangements';
import { networkLayout } from './network-layout';
import { NetworkCanvas, inks } from './NetworkCanvas';
import { Constellations } from './Constellations';
import type { ViewProps } from './workspace';
import './networks.css';

function usePersonInspector(selectedId: string) {
  const [portal, setPortal] = useState<HTMLElement | null>(null);
  useLayoutEffect(
    () => setPortal(selectedId ? document.getElementById('scene-inspector-tools') : null),
    [selectedId],
  );
  return portal;
}

function NetworkGraph(props: ViewProps & { portal: HTMLElement | null }) {
  const { people, data, settings, setting, selectedId } = props;
  const graph = useMemo(() => networkLayout(data, people), [data, people]);
  const layerString = settings.layers ?? layers.slice(0, 3).join('|');
  const active = useMemo(() => layers.filter((l) => layerString.split('|').includes(l)), [layerString]);
  const [controls, setControls] = useState(false);
  const [edgeId, setEdgeId] = useState('');
  const eligibleEdges = useMemo(() => graph.edges.filter((e) => active.includes(e.layer)), [graph, active]);
  const indexed = useMemo(
    () => new Map(eligibleEdges.map((e) => [JSON.stringify([e.from.id, e.to.id, e.label]), e])),
    [eligibleEdges],
  );
  const inspected = indexed.get(edgeId);
  const linked = useMemo(
    () => (graph.incident.get(selectedId) ?? []).filter((e) => active.includes(e.layer)),
    [graph, selectedId, active],
  );
  const chooser = selectedId ? linked : eligibleEdges;
  const { portal } = props;
  function open(n: NetNode) {
    if (n.person) props.selectPerson(n.id);
    else
      props.inspectGroup(n.label, [
        ...new Set(eligibleEdges.filter((e) => e.to === n).map((e) => e.from.id)),
      ]);
  }
  function toggle(layer: Layer) {
    setEdgeId('');
    setting(
      'layers',
      (active.includes(layer) ? active.filter((l) => l !== layer) : [...active, layer]).join('|'),
    );
  }
  const edgeKey = (e: (typeof eligibleEdges)[number]) => JSON.stringify([e.from.id, e.to.id, e.label]);
  return (
    <section
      className={'network-plane' + (props.paused ? ' no-motion' : '')}
      aria-label="Community network exploration"
    >
      <NetworkCanvas
        graph={graph}
        selected={selectedId}
        findSequence={props.findSequence}
        highlighted={props.highlighted}
        carrying={props.carrying}
        active={active}
        inspected={inspected}
        onNode={open}
        onEdge={(e) => setEdgeId(edgeKey(e))}
        resetKey={props.resetKey}
        paused={props.paused}
      />
      <div className="network-meta">
        <span className="network-legend-dot" />
        {graph.islands.length.toLocaleString()} family islands
        <span className="network-keyline" />
        {graph.isolated.toLocaleString()} without visible family links
        {!!people.length && <span className="network-name-hint">Hover a person’s dot for their name</span>}
      </div>
      <div className="network-tools">
        <button aria-expanded={controls} onClick={() => setControls(!controls)}>
          Connection layers <b>{active.length}</b>
        </button>
        {controls && (
          <fieldset className="network-menu">
            <legend className="sr-only">Connection layers</legend>
            <small>{eligibleEdges.length.toLocaleString()} enabled connections</small>
            {layers.map((l) => (
              <label key={l}>
                <input type="checkbox" checked={active.includes(l)} onChange={() => toggle(l)} />
                <i style={{ background: inks[l] }} />
                {l}
              </label>
            ))}
          </fieldset>
        )}
        <label className="network-connection-pick">
          <select
            aria-label="Inspect a connection"
            value={inspected ? edgeId : ''}
            onChange={(e) => setEdgeId(e.target.value)}
          >
            <option value="">
              {!chooser.length
                ? 'No visible connections'
                : chooser.length > 200
                  ? 'Find someone to inspect connections'
                  : 'Inspect a connection'}
            </option>
            {(chooser.length <= 200 || selectedId ? chooser : []).map((e) => (
              <option key={edgeKey(e)} value={edgeKey(e)}>
                {e.label}
              </option>
            ))}
            {inspected && !chooser.includes(inspected) && <option value={edgeId}>{inspected.label}</option>}
          </select>
        </label>
      </div>
      {!!inspected && (
        <section aria-label="Recorded connection" className="network-edge">
          <button className="network-close" aria-label="Close connection" onClick={() => setEdgeId('')}>
            ×
          </button>
          <small>{inspected.layer}</small>
          <p>{inspected.label}</p>
          <button onClick={() => open(inspected.from)}>Inspect {inspected.from.label}</button>
          <button onClick={() => open(inspected.to)}>Inspect {inspected.to.label}</button>
        </section>
      )}
      {!people.length && <p className="network-empty">No eligible people to display.</p>}
      {portal && (!props.visitorPersonId || linked.some(e => !layers.slice(0, 3).includes(e.layer))) &&
        createPortal(
          <div className="network-follow">
            <h3>{props.visitorPersonId ? 'Other recorded connections' : 'Recorded connections'}</h3>
            {!linked.length && <p>No connections in the enabled layers.</p>}
            {linked.filter(e => !props.visitorPersonId || !layers.slice(0, 3).includes(e.layer)).map((e) => {
              const other = e.from.id === selectedId ? e.to : e.from;
              return (
                <button
                  key={edgeKey(e)}
                  aria-label={'Follow ' + other.label + ' · ' + e.layer}
                  onClick={() => open(other)}
                >
                  <span>{other.label}</span>
                  <small>
                    {e.layer === 'Parent / child' ? (e.from.id === selectedId ? 'Child' : 'Parent') : e.layer}{' '}
                    ↗
                  </small>
                </button>
              );
            })}
          </div>,
          portal,
        )}
    </section>
  );
}

export function Networks(props: ViewProps) {
  const portal = usePersonInspector(props.selectedId);
  return props.view === 'Community network' ? (
    <NetworkGraph key={props.resetKey} {...props} portal={portal} />
  ) : (
    <Constellations {...props} portal={portal} />
  );
}
