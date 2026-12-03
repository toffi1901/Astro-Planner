import { useMemo } from 'react';
import Globe from 'react-globe.gl';

export function SatellitesGlobe({ flights }) {
  const paths = useMemo(
    () =>
      flights
        .filter((flight) => flight.ground_track?.length > 1)
        .map((flight) => ({
          id: `${flight.norad_id}-${flight.start_time}`,
          name: flight.satellite_name,
          ground_track: flight.ground_track,
        })),
    [flights]
  );

  return (
    <Globe
      width={800}
      height={520}
      backgroundColor="rgba(0,0,0,0)"
      globeImageUrl="//unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
      pathsData={paths}
      pathPoints={(path) => path.ground_track}
      pathPointLat={(point) => point.latitude}
      pathPointLng={(point) => point.longitude}
      pathColor={() => '#38bdf8'}
      pathStroke={2}
      pathDashLength={0.02}
      pathDashGap={0.005}
      pathDashAnimateTime={2500}
      pathAltitude={0.001}
    />
  );
}