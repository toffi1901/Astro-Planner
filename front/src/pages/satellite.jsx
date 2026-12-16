import { Link } from "react-router";
import { useEffect, useState } from "react";
import { filterSatellites, predictSatellite } from "../api.js";
import { useAuth } from "../auth.jsx";
import { SatellitesGlobe } from "./sat_globe.jsx";
import SatellitesTable, { getFlightId } from "./sat_tbl.jsx";

const TYPES = ["iss", "starlink", "scientific", "weather", "communication", "other"];
const PREDICT_DAYS = 3;

const pad = (v) => String(v).padStart(2, "0");
const toLocalValue = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

function getDefaultRange() {
  const start = new Date();
  const end = new Date(start.getTime() + PREDICT_DAYS * 24 * 60 * 60 * 1000);
  return { start: toLocalValue(start), end: toLocalValue(end) };
}

function Satellite() {
  // профиль уже загружен при входе: повторный запрос не нужен
  const { user } = useAuth();
  const [error, setError] = useState("");

  const [mode, setMode] = useState("");        // "", "type", "name", "favorites"
  const [value, setValue] = useState("");
  const [sats, setSats] = useState([]);
  const [satsLoading, setSatsLoading] = useState(false);

  const [selectedSat, setSelectedSat] = useState(null);
  const [range, setRange] = useState(getDefaultRange);
  const [flights, setFlights] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [predicting, setPredicting] = useState(false);

  async function loadSats(nextMode = mode, nextValue = value) {
    setSatsLoading(true);
    setError("");
    try {
      const data = await filterSatellites(nextMode, nextValue);
      setSats(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
      setSats([]);
    } finally {
      setSatsLoading(false);
    }
  }

  useEffect(() => { loadSats("", ""); }, []);

  function changeMode(e) {
    const m = e.target.value;
    setMode(m);
    setValue("");
    if (m === "" || m === "favorites") loadSats(m, "");
    // для типа сразу показываем спутники первого типа из списка
    if (m === "type") {
      setValue(TYPES[0]);
      loadSats("type", TYPES[0]);
    }
  }

  function changeType(e) {
    setValue(e.target.value);
    loadSats("type", e.target.value);
  }

  function submitName(e) {
    e.preventDefault();
    if (!value.trim()) return setError("Введите название");
    loadSats("name", value.trim());
  }

  async function predict(e) {
    e.preventDefault();
    if (!selectedSat) return setError("Выберите спутник");
    const start = new Date(range.start);
    const end = new Date(range.end);
    if (end <= start) return setError("Конец должен быть позже начала");
    if (end - start > 7 * 24 * 3600 * 1000) return setError("Интервал не больше 7 дней");

    setError("");
    setPredicting(true);
    try {
      const data = await predictSatellite(selectedSat.norad_id, range.start, range.end); // поле norad_id
      const list = data.passes ?? [];
      setFlights(list);
      setSelectedIds(list.map(getFlightId));
    } catch (e) {
      setError(e.message);
      setFlights(null);
    } finally {
      setPredicting(false);
    }
  }

  const toggleFlight = (id) =>
    setSelectedIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const toggleAll = (checked) =>
    setSelectedIds(checked ? (flights ?? []).map(getFlightId) : []);

  const hasCoordinates = user?.latitude != null && user?.longitude != null;

  if (!user) return <p>Загрузка...</p>;
  if (!hasCoordinates) {
    return (
      <div>
        <h1>Astro Planner</h1>
        <p>Задайте координаты в профиле</p>
        <Link to="/profile">Перейти в профиль</Link>
      </div>
    );
  }

  const selectedFlights = (flights ?? []).filter((f) => selectedIds.includes(getFlightId(f)));

  return (
    <div>
      <h1>Наблюдения</h1>
      {error && <p role="alert" style={{ color: "red" }}>{error}</p>}

      <h2>Спутники</h2>
      <div>
        <select value={mode} onChange={changeMode}>
          <option value="">Все</option>
          <option value="type">По типу</option>
          <option value="name">По названию</option>
          <option value="favorites">Избранные</option>
        </select>

        {mode === "type" && (
          <select value={value || TYPES[0]} onChange={changeType}>
            {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        )}

        {mode === "name" && (
          <form onSubmit={submitName} style={{ display: "inline" }}>
            <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Название" />
            <button>Найти</button>
          </form>
        )}
      </div>

      {satsLoading ? <p>Загрузка...</p> : sats.length === 0 ? <p>Ничего не найдено</p> : (
        <table>
          <thead>
            <tr><th></th><th>Название</th><th>NORAD</th><th>Тип</th></tr>
          </thead>
          <tbody>
            {sats.map((s) => (
              <tr key={s.norad_id}>
                <td>
                  <input type="radio" name="sat"
                    checked={selectedSat?.norad_id === s.norad_id}
                    onChange={() => setSelectedSat(s)} />
                </td>
                <td>{s.name}</td>
                <td>{s.norad_id}</td>
                <td>{s.type}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>Интервал наблюдения</h2>
      <form onSubmit={predict}>
        <label>Начало</label>
        <input type="datetime-local" value={range.start}
          onChange={(e) => setRange({ ...range, start: e.target.value })} />
        <label>Конец</label>
        <input type="datetime-local" value={range.end}
          onChange={(e) => setRange({ ...range, end: e.target.value })} />
        <button disabled={predicting || !selectedSat}>
          {predicting ? "Считаем..." : `Найти пролёты${selectedSat ? `: ${selectedSat.name}` : ""}`}
        </button>
      </form>

      {flights !== null && flights.length === 0 && <p>Пролётов в этом интервале не найдено.</p>}
      {flights?.length > 0 && (
        <>
          <h2>Пролеты</h2>
          <SatellitesTable flights={flights} selectedIds={selectedIds}
            onToggle={toggleFlight} onToggleAll={toggleAll} />
          <h2>Выбранные пролеты</h2>
          <SatellitesGlobe flights={selectedFlights} />
        </>
      )}
    </div>
  );
}

export default Satellite;