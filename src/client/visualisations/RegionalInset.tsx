import { useEffect, useMemo, useState } from 'react';
import type { FeatureCollection, Geometry, Position } from 'geojson';
import type { PlaceGroup } from './geography-model';
import { highlightedCount, highlightedLabel } from './workspace';

type Bounds = [west: number, south: number, east: number, north: number];
const acholi: Bounds = [31.44, 2.12, 33.88, 3.92];
const gulu: Bounds = [31.44, 2.5, 32.93, 3.45];
const fileNames = ['districts', 'rivers', 'places', 'water', 'countries'] as const;
type FileName = (typeof fileNames)[number];

function coordinates(geometry: Geometry): Position[][] {
  switch (geometry.type) {
    case 'Point':
      return [[geometry.coordinates]];
    case 'LineString':
      return [geometry.coordinates];
    case 'Polygon':
    case 'MultiLineString':
      return geometry.coordinates;
    case 'MultiPolygon':
      return geometry.coordinates.flat();
    default:
      return [];
  }
}

async function readLayer(name: FileName) {
  const response = await fetch('/atlas/' + name + '.geojson');
  if (!response.ok) throw new Error('Could not load local geography.');
  const geo = (await response.json()) as FeatureCollection;
  return geo.features.map((f) => {
    const rings = coordinates(f.geometry);
    const box: Bounds = [Infinity, Infinity, -Infinity, -Infinity];
    const closed = f.geometry.type.includes('Polygon');
    const d =
      f.geometry.type === 'Point'
        ? ''
        : rings
            .map(
              (ring) =>
                ring.map(([x, y], i) => (i ? 'L' : 'M') + x + ',' + -y).join('') + (closed ? 'Z' : ''),
            )
            .join('');
    for (const ring of rings)
      for (const [x, y] of ring) {
        box[0] = Math.min(box[0], x);
        box[2] = Math.max(box[2], x);
        box[1] = Math.min(box[1], y);
        box[3] = Math.max(box[3], y);
      }
    return { name: String(f.properties?.name ?? ''), rank: Number(f.properties?.rank ?? 0), box, d };
  });
}
type Layers = Record<FileName, Awaited<ReturnType<typeof readLayer>>>;
let layers: Promise<Layers> | undefined;
function loadLayers() {
  return (layers ??= Promise.all(fileNames.map(async (key) => [key, await readLayer(key)] as const))
    .then((entries) => Object.fromEntries(entries) as Layers)
    .catch((error: unknown) => {
      layers = undefined;
      throw error;
    }));
}

export function regionBounds(name: string, places: PlaceGroup[], selected = ''): Bounds {
  if (name === 'Northern Uganda' || (name === 'Uganda' && selected.startsWith('Gulu '))) {
    return selected.startsWith('Gulu ') ? gulu : acholi;
  }
  const xs = places.map((p) => p.place.lon),
    ys = places.map((p) => p.place.lat);
  const west = Math.min(...xs),
    east = Math.max(...xs),
    south = Math.min(...ys),
    north = Math.max(...ys);
  const mx = Math.max(0.9, (east - west) * 0.18),
    my = Math.max(0.7, (north - south) * 0.18);
  return [west - mx, south - my, east + mx, north + my];
}

export function RegionalInset({
  region,
  bounds,
  places,
  selected,
  select,
  highlighted,
}: {
  region: string;
  bounds: Bounds;
  places: PlaceGroup[];
  selected: string;
  select: (name: string) => void;
  highlighted?: ReadonlySet<string>;
}) {
  const [data, setData] = useState<Layers>();
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let live = true;
    setError(false);
    loadLayers().then(
      (value) => {
        if (live) setData(value);
      },
      () => {
        if (live) setError(true);
      },
    );
    return () => {
      live = false;
    };
  }, [attempt]);
  const [w, s, e, n] = bounds;
  const aspect = Math.max(0.25, Math.cos(((s + n) * Math.PI) / 360));
  const scale = Math.min(740 / ((e - w) * aspect), 426 / (n - s));
  const sx = scale * aspect,
    tx = 400 - ((w + e) * sx) / 2,
    ty = 238 + ((s + n) * scale) / 2;
  const project = (lon: number, lat: number) => ({ x: tx + lon * sx, y: ty - lat * scale });
  const visible = useMemo(() => {
    if (!data) return;
    // The SVG extends beyond the fitted bounds on one axis.
    const viewport = [(0 - tx) / sx, (ty - 480) / scale, (800 - tx) / sx, ty / scale];
    return Object.fromEntries(
      fileNames.map((k) => [
        k,
        data[k].filter(
          (f) =>
            f.box[2] >= viewport[0] &&
            f.box[0] <= viewport[2] &&
            f.box[3] >= viewport[1] &&
            f.box[1] <= viewport[3],
        ),
      ]),
    ) as Layers;
  }, [data, tx, ty, scale, sx]);
  const marks = places.filter(
    ({ place }) => place.lon >= w && place.lon <= e && place.lat >= s && place.lat <= n,
  );
  const uganda = region === 'Uganda' || region === 'Northern Uganda';
  const labelBoxes: { x: number; y: number; w: number; h: number }[] = [];
  function label(x: number, y: number, text: string, width: number, height: number) {
    const box = { x, y: y - height, w: width, h: height };
    if (
      x < 0 ||
      x + width > 800 ||
      y > 480 ||
      y - height < 0 ||
      labelBoxes.some((b) => x < b.x + b.w + 5 && x + width + 5 > b.x && box.y < b.y + b.h + 3 && y + 3 > b.y)
    )
      return false;
    labelBoxes.push(box);
    return true;
  }
  const labelled = [...marks]
    .sort((a, b) => Number(b.place.label.startsWith('Gulu')) - Number(a.place.label.startsWith('Gulu')))
    .map((mark) => {
      const p = mark.place,
        point = project(p.lon, p.lat),
        short = p.label.split(',')[0];
      const city = p.label.startsWith('Gulu City'),
        district = p.label.startsWith('Gulu District');
      const left = city ? point.x - 82 : Math.min(point.x + 11, 794 - short.length * 8);
      const top = point.y + (city ? 19 : district ? -14 : -7);
      const show = label(left, top, short, short.length * 8, 15);
      return { ...mark, ...point, left, top, short, show };
    });
  if (!visible)
    return (
      <div className="geo-load" role="status">
        {error ? (
          <>
            Local map layers could not load. <button onClick={() => retry((a) => a + 1)}>Retry</button>
          </>
        ) : (
          'Loading local map layers…'
        )}
      </div>
    );
  const transform = 'translate(' + tx + ' ' + ty + ') scale(' + sx + ' ' + scale + ')';
  return (
    <svg
      className="geo-region-svg"
      viewBox="0 0 800 480"
      role="group"
      aria-label={'Reference places in ' + region}
    >
      <g transform={transform} fillRule="evenodd">
        {visible.countries.map((f) => (
          <path key={f.name} className="geo-land" d={f.d} />
        ))}
        {visible.water.map((f, i) => (
          <path key={i} className="geo-lake" d={f.d} />
        ))}
        {visible.rivers.map((f, i) => (
          <path key={i} className="geo-river" d={f.d} />
        ))}
        {uganda &&
          visible.districts.map((f) => {
            const name = f.name + ', Uganda';
            return (
              <path
                key={name}
                className={'geo-district' + (selected === name ? ' chosen' : '')}
                role="button"
                tabIndex={0}
                aria-label={f.name + ' boundary'}
                aria-pressed={selected === name}
                d={f.d}
                onClick={() => select(name)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    select(name);
                  }
                }}
              >
                <title>{f.name}</title>
              </path>
            );
          })}
      </g>
      {visible.places
        .sort((a, b) => a.rank - b.rank)
        .map((f, i) => {
          const { x, y } = project(f.box[0], f.box[1]);
          if (
            marks.some(
              (m) =>
                Math.hypot(x - project(m.place.lon, m.place.lat).x, y - project(m.place.lon, m.place.lat).y) <
                16,
            )
          )
            return null;
          if (!label(x + 4, y - 2, f.name, f.name.length * 6, 10)) return null;
          return (
            <g key={i} className="geo-settlement">
              <circle cx={x} cy={y} r="2" />
              <text x={x + 4} y={y - 2}>
                {f.name}
              </text>
            </g>
          );
        })}
      {labelled.map(({ place, ids, x, y, left, top, short, show }) => {
        const count = highlightedCount(ids, highlighted);
        const radius = selected === place.label ? 9 : 5;
        return (
        <g
          key={place.label}
          className={'geo-regional-mark' + (selected === place.label ? ' chosen' : '')}
          role="button"
          tabIndex={0}
          aria-label={'Map group ' + place.label + ', ' + ids.length + ' people' + (count ? ', ' + highlightedLabel(count) : '')}
          onClick={() => select(place.label)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              select(place.label);
            }
          }}
        >
          <title>
            {place.label} · {ids.length} people{count > 0 && ' · ' + highlightedLabel(count)}
          </title>
          <circle cx={x} cy={y} r={radius} />
          {count > 0 && <circle className="geo-carried-share" cx={x} cy={y} r={radius * Math.sqrt(count / ids.length)} />}
          {show && (
            <>
              <path d={'M' + x + ',' + y + 'L' + (left + 2) + ',' + (top + 2)} />
              <text x={left} y={top}>
                {short}
              </text>
            </>
          )}
        </g>
        );
      })}
    </svg>
  );
}
