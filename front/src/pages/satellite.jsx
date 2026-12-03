import { Link } from "react-router";
import { useEffect, useState } from "react";
import { getProfile } from "../api";
import { SatellitesGlobe } from "./sat_globe.jsx";
import SatellitesTable, { getFlightId } from "./sat_tbl.jsx"

import test_data from "./tst.json";

const filghtsArray = test_data.passes;

const PREDICT_DAYS = 3;

function toDatetimeLocalValue(date) {
  const pad = (value) => String(value).padStart(2, "0");

  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join("-") + "T" + [
    pad(date.getHours()),
    pad(date.getMinutes()),
  ].join(":");
}

function getDefaultRange() {
  const start = new Date();
  const end = new Date(start.getTime() + PREDICT_DAYS * 24 * 60 * 60 * 1000);

  return {
    start: toDatetimeLocalValue(start),
    end: toDatetimeLocalValue(end),
  };
}

function Satellite() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);

  const [flights] = useState(filghtsArray);
  const [selectedIds, setSelectedIds] = useState(() =>
    filghtsArray.map(getFlightId)
  );

  useEffect(() => {
    getProfile()
      .then(setProfile)
      .catch((e) => setError(e.message));
  }, []);

  const hasCoordinates = profile?.latitude != null && profile?.longitude != null;

  const toggleFlight = (id) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((selectedId) => selectedId !== id)
        : [...current, id]
    );
  };

  const selectedFlights = flights.filter((flight) =>
    selectedIds.includes(getFlightId(flight))
  );

  if (!hasCoordinates) {
    return (
      <div>
        <h1>Astro Planner</h1>
        <p>Задайте координаты в профиле</p>
        <Link to="/profile">Перейти в профиль</Link>
      </div>
    );
  }

  return (
    <div>
      <h1>Astro Planner</h1>
      <p>Здесь будут ваши наблюдения</p>
      <label htmlFor="form">Здесть мог бы задаваться интервал наблюдения</label>
      <form>
        <label htmlFor="number">Начало наблюдения</label>
        <input type="date"/>
        <label htmlFor="number">Конец наблюдения</label>
        <input type="date"/>
        <button>Сохранить</button>
      </form>
      {error && <p role="alert">Ошибка: {error}</p>}

      {flights.length > 0 && (
        <>
          <h2>Пролёты за 3 дня</h2>
          <h3>потому что бэк не прислал точки для отрисовки полетов(((</h3>
          <h5>Но я сама виновата, потому что села делать это вчера</h5>

          <SatellitesTable
            flights={flights}
            selectedIds={selectedIds}
            onToggle={toggleFlight}
          />

          <h2>Выбранные пролёты</h2>
          <SatellitesGlobe flights={selectedFlights} />
        </>
      )}

      {flights.length === 0 && (
        <p>В ближайшие 3 дня пролётов не найдено.</p>
      )}
    </div>
  );
}

export default Satellite;