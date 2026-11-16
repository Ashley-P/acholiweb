# Offline geography sources and matching

Both views use local reference files. Their purpose is to compare the visible recorded labels at place and country level. Positions describe the catalogue feature. Individual records supply no coordinates.

## Data included

- Natural Earth Vector v5.1.2 supplies the 1:110m Admin 0 world polygons and 1:10m populated-place points for 59 overseas labels. The original public-domain data allow adaptation and redistribution. The bundled country rings omit unrelated attributes and use two decimal places. Place entries retain the Natural Earth ID, position rounded to three decimal places and the seed’s city and country labels. Natural Earth's generalized boundaries follow its de facto policy. Small countries can fall below this scale. [Versioned source](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2/geojson) · [Boundary conventions](https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/) · [Terms](https://www.naturalearthdata.com/about/terms-of-use/)
- GeoNames supplies the Uganda country extract under Creative Commons Attribution 4.0. Eleven selected entries retain the GeoNames identifier, with WGS84 positions rounded to three decimal places. Eight administrative features (ADM2) represent districts. Gulu City, Kampala City and Kitgum Municipality use their respective populated-place reference points. The latter represents the municipal seat. These changes and label choices are AcholiWeb’s. [GeoNames Uganda extract](https://download.geonames.org/export/dump/UG.zip) · [Data fields and licence](https://download.geonames.org/export/dump/readme.txt) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Matching and interpretation

A full catalogue label must match after whitespace and case normalization. Bare names such as “Gulu”, country suffixes on custom text and ambiguous spellings have no reference point. An unmatched visible label counts as Unmapped. Empty or undisclosed fields count as unavailable. An identifiable person can occur once in a residence group and once in an endpoint pair under a given basis.

Country grouping uses catalogue metadata. The flat overview colours represented countries and places a selectable count at their most populated recorded reference place. Country selection frames its eligible reference places at a closer scale. The base map's coarse national boundaries serve as geographic context at all scales. A list provides exact selection in crowded areas.

The globe connects recorded home-area/residence or birthplace/residence references. Coordinates and arcs are geographic presentation aids. They provide no evidence of an individual's exact address, travel, relocation dates or route. Same-reference endpoint pairs remain selectable in the pair list and contribute to counts. All registry-dependent grouping happens after the permitted snapshot reaches the client.
