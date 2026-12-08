import { useEffect, useState, useCallback } from "react";
import { getProfile, updateLocation } from "../api.js";
import LocationPicker from "./globe.jsx";
import gnome from "../assets/6501666.jpg";
import ChangePasswordForm from "./sessions/change_password.jsx";
import SessionsList from "./sessions/session_list.jsx";

function Profile() {
  const [profile, setProfile] = useState(null);
  const [lat, setLat] = useState("");
  const [lon, setLon] = useState("");
  const [error, setError] = useState("");
  const [curlat, setCurLat] = useState(null);
  const [curlon, setCurLon] = useState(null);

  const handlePick = useCallback((la, lo) => {
    setLat(la.toFixed(4));
    setLon(lo.toFixed(4));
  }, []);

  useEffect(() => {
      getProfile()
      .then((d) => {
        setProfile(d);
        setLat(d.latitude ?? "");
        setLon(d.longitude ?? "");
        setCurLat(d.latitude ?? "");
        setCurLon(d.longitude ?? "");
      })
      .catch((e) => setError(e.message));
  }, []);

  async function save(e) {
    e.preventDefault();
    try {
      await updateLocation(Number(lat), Number(lon));
      setError("");
      setCurLat(Number(lat));
      setCurLon(Number(lon));
    } catch (err) {
      setError(err.status === 400 ? "Координаты вне диапазона" : err.message);
    }
  }

  if (!profile) return <p>{error || "Загрузка..."}</p>;

  return (
    <div>
      <h1>Astro Planner Profile</h1>
      <p>{profile.email} ({profile.role})</p>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <p>
        Ваши координаты:{" "}
        {curlat !== null && curlon !== null ? `${curlat}, ${curlon}` : "не заданы"}
      </p>
      <label htmlFor="form">Обновить координаты</label>
      <form onSubmit={save}>
        <label htmlFor="number">latitude</label>
        <input type="number" step="any" value={lat} onChange={(e) => setLat(e.target.value)} />
        <label htmlFor="number">longitude</label>
        <input type="number" step="any" value={lon} onChange={(e) => setLon(e.target.value)} />
        <button>Сохранить</button>
      </form>
      <LocationPicker lat={Number(lat) || null} lon={Number(lon) || null} onPick={handlePick}/>
      <ChangePasswordForm />
      <SessionsList />
      <img src={gnome} alt="gnome" width={100} height={100}/>
    </div>
  );
}

export default Profile;