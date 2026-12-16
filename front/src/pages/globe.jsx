import { memo, useMemo, useRef, useCallback } from "react";
import Globe from "react-globe.gl";

const LocationPicker = memo(function LocationPicker({ lat, lon, onPick }) {
  const globeRef = useRef();

  const points = useMemo(
    () => (lat != null && lon != null ? [{ lat, lng: lon }] : []),
    [lat, lon]
  );

  const handleClick = useCallback(
    ({ lat, lng }) => onPick(lat, lng),
    [onPick]
  );

  return (
    <Globe
      ref={globeRef}
      width={800}
      height={520}
      backgroundColor="rgba(0,0,0,0)"
      globeImageUrl="//unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
      onGlobeClick={handleClick}
      pointsData={points}
      pointAltitude={0.02}
      pointRadius={0.6}
      pointColor={() => "red"}
    />
  );
});

export default LocationPicker;