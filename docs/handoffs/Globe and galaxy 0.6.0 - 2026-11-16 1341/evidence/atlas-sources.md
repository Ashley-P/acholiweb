# Diaspora globe offline atlas

The globe loads its basemap from `public/atlas/` on the same origin as AcholiWeb. The files contain geographic reference data. Registry-dependent counts, selections and connections come from the viewer's permitted snapshot. A settlement label can appear anywhere the atlas provides context, including places with zero recorded people. [Registry label matching and coordinates](offline-geography.md)

| File | Contents | Shipped bytes |
| --- | --- | ---: |
| `relief/{z}/{x}/{y}.jpg` | 85 Earth-image tiles across zooms 0–3 | 448,086 |
| `countries.geojson` | 242 national and territorial features | 544,433 |
| `country-labels.geojson` | One Natural Earth label position per national or territorial feature | 30,849 |
| `districts.geojson` | Eight Acholi district outlines and Gulu City | 53,609 |
| `water.geojson` | 194 lake polygons | 243,292 |
| `rivers.geojson` | 82 named river features across Uganda and Europe | 68,794 |
| `places.geojson` | 1,227 settlement reference points | 146,503 |

### Earth imagery

NASA Earth Observatory's *Blue Marble: Next Generation*, produced by Reto Stöckli, supplies the August 2004 land-colour composite with shaded topography. AcholiWeb resampled the 5,400 × 2,700 equirectangular JPEG into a 2,048 × 2,048 Web Mercator mosaic and encoded its four zoom levels into 256-pixel JPEG tiles. The raster provides a planetary view of terrain and vegetation. Deep oceans have a uniform colour in the source and fine local detail comes from the separate vector layers. NASA permits informational use under its media guidelines. [NASA imagery and download](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/) · [Credits and source limitations](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/) · [NASA media terms](https://www.nasa.gov/nasa-brand-center/images-and-media/)

### World and regional geography

The national boundaries and coastlines come from Natural Earth Vector v5.1.2, Admin 0 Countries at 1:50m. Natural Earth Lakes and Populated Places at 1:10m supply hydrography and settlement context. All three datasets are public domain. AcholiWeb simplifies rings, rounds polygon coordinates to three decimal places, and retains a subset of labels and original country label positions. The lake selection covers major lakes worldwide with additional detail in East Africa and Europe. The settlement selection follows Natural Earth's scale ranks with additional regional labels in those areas. Natural Earth's boundaries follow its de facto representation and include generalisations at this scale. [Versioned Natural Earth vectors](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2/geojson) · [Boundary conventions](https://www.naturalearthdata.com/about/disputed-boundaries-policy/) · [Public-domain terms](https://www.naturalearthdata.com/about/terms-of-use/)

Natural Earth's 1:10m Rivers and Lake Centerlines provide additional landmarks such as the Albert Nile, Victoria Nile, Thames and Seine. AcholiWeb retained named river segments through Uganda and Europe, simplified the lines and rounded coordinates to three decimal places. [Versioned river data](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_10m_rivers_lake_centerlines.geojson) · [Public-domain terms](https://www.naturalearthdata.com/about/terms-of-use/)

GeoNames contributes additional populated places around the eight northern Uganda districts. AcholiWeb selected a spatially spaced subset from the Uganda country extract dated 16 November 2026 and rounded the WGS84 coordinates to four decimal places. Eight additional points inside Gulu City identify neighbourhoods and settlements at local zoom. Small settlement labels provide orientation between district seats. [GeoNames Uganda extract](https://download.geonames.org/export/dump/UG.zip) · [Fields and licence](https://download.geonames.org/export/dump/readme.txt) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

### Northern Uganda administrative areas

The uganda-locale project processed administrative boundaries from Uganda Bureau of Statistics NPHC 2024 and Electoral Commission 2025 data. Uganda Open Data distributes the derived polygons under CC BY 4.0. AcholiWeb selected the eight Acholi districts and the separately coded Gulu City, simplified their rings, rounded coordinates to four decimal places and qualified the display names. Each selected feature has a source polygon marked as directly matched. The national statistics office's original boundaries remain the reference for administrative use. [Uganda Open Data release and attribution](https://opendata.ssmusoke.dev/public/datasets/administrative-boundaries) · [Districts download](https://opendata.ssmusoke.dev/download/administrative-boundaries/districts.geojson) · [uganda-locale project](https://github.com/kakandemanwell/uganda) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

Gulu City has UBOS code 339 and Gulu District has code 304. Their catalogue reference points each fall inside their corresponding outline, as do the reference points for the seven other represented districts. A district marker represents the whole named area. Kitgum Municipality has a settlement reference within Kitgum District and uses that point at this scale.
