'use client';
/* eslint-disable react-refresh/only-export-components -- MapCN registry exports an intentional component suite. */

export {
  useMap,
  usePrefersReducedMotion,
  type MapRef,
  type MapViewport,
  type MapStyleOption,
} from './map-parts/context';
export { Map, type MapProps } from './map-parts/MapCanvas';
export {
  MapMarker,
  MarkerContent,
  MarkerPopup,
  MarkerTooltip,
  MarkerLabel,
  MapPopup,
  type MapMarkerProps,
  type MarkerContentProps,
  type MarkerPopupProps,
  type MarkerTooltipProps,
  type MarkerLabelProps,
  type MapPopupProps,
} from './map-parts/markers';
export {
  MapDirections,
  type MapDirectionsProps,
  type MapDirectionsPresentation,
  type MapDirectionOption,
} from './map-parts/MapDirections';
export { MapControls, type MapControlsProps } from './map-parts/MapControls';
export { MapRoute, type MapRouteProps } from './map-parts/MapRoute';
export {
  MapGeoJSON,
  type MapGeoJSONData,
  type MapGeoJSONFeature,
  type MapGeoJSONEvent,
  type MapGeoJSONProps,
} from './map-parts/MapGeoJSON';
export {
  MapArc,
  type MapArcDatum,
  type MapArcEvent,
  type MapArcProps,
} from './map-parts/MapArc';
export {
  MapClusterLayer,
  type MapClusterLayerProps,
} from './map-parts/MapClusterLayer';
