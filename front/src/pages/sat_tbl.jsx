const formatTime = (value) =>
  new Date(value).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

const formatNumber = (value, unit = '') =>
  value == null ? '—' : `${value.toFixed(1)}${unit ? ` ${unit}` : ''}`;

export default function SatellitesTable({ flights, selectedIds, onToggle }) {
  const allSelected = flights.length > 0 && selectedIds.length === flights.length;

  return (
    <table>
      <thead>
        <tr>
          <th>
            <input
              type="checkbox"
              checked={allSelected}
              onChange={(event) =>
                onToggle(
                  event.target.checked ? flights.map((flight) => getFlightId(flight)) : []
                )
              }
            />
          </th>
          <th>Спутник</th>
          <th>NORAD</th>
          <th>Начало</th>
          <th>Конец</th>
          <th>Макс. высота</th>
          <th>Появление</th>
          <th>Азимут появления</th>
          <th>Уход</th>
          <th>Азимут ухода</th>
          <th>Зв. величина</th>
        </tr>
      </thead>

      <tbody>
        {flights.map((flight) => {
          const id = getFlightId(flight);
          const checked = selectedIds.includes(id);

          return (
            <tr key={id}>
              <td>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(id)}
                />
              </td>
              <td>{flight.satellite_name}</td>
              <td>{flight.norad_id}</td>
              <td>{formatTime(flight.start_time)}</td>
              <td>{formatTime(flight.end_time)}</td>
              <td>{formatNumber(flight.max_altitude, '°')}</td>
              <td>{flight.start_direction}</td>
              <td>{formatNumber(flight.start_azimuth, '°')}</td>
              <td>{flight.end_direction}</td>
              <td>{formatNumber(flight.end_azimuth, '°')}</td>
              <td>{formatNumber(flight.magnitude)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function getFlightId(flight) {
  return `${flight.norad_id}-${flight.start_time}`;
}