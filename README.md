# Chrysler

[Explore the Chrysler Building in 3D](https://chrysler-eb8.pages.dev/)

This architectural study uses a detailed exterior reconstruction and white massing for the surrounding blocks. The viewer adapts the navigation, camera menu, toolbar and renderings gallery of [Collector’s Garage](https://github.com/Terra-Alchemy/luxury-garage).

## Explore

Drag to orbit, right-drag or use two fingers to pan, and scroll or pinch to zoom. Double-click a surface to move closer. Choose a named view or step with the arrow keys. Home resets the view and H toggles the controls. **Copy view** makes a link to the current camera and context setting.

Section Cut slices the surrounding buildings 13 metres above the street. A dark outline and diagonal hatching mark the cut surfaces. The lower floors stay at scale, and buildings below the cut retain their roofs. Older links with `context=Low` open this view. Full restores the modeled skyline. Off isolates the Chrysler Building.

## Model

The Blender exterior and renderings use the [NYC Landmarks Preservation Commission report](https://s-media.nyc.gov/agencies/lpc/lp/0992.pdf) and photographs as references. The surroundings use [NYC building footprints and roof heights](https://services2.arcgis.com/IsDCghZ73NgoYoz5/ArcGIS/rest/services/NYC_Building_Footprint/FeatureServer), aligned to the local street grid. Building forms, setback geometry and street furnishings are illustrative. This is neither a survey nor a historical map of 1930.

The five GLBs are grouped by material, compressed with meshoptimizer and wrapped in gzip. Coordinates use metres, with Y up. The site serves all assets locally.

## Development and release

Use Node 22. Run `npm ci`, `npm test`, `npm run build` and `npm run preview`. The tests decode all layers and check dimensions, mesh indices and image files.

Submit changes by pull request to main. This direct-upload Cloudflare Pages project has a manual production release. After checks and an authorized GitHub merge, verify the merged SHA against the current remote main tip. In a clean isolated checkout of that SHA, repeat the tests and build, then publish dist to the chrysler Pages project on main. Verify the live viewer and shared links.
