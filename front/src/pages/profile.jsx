import { useState, useCallback } from "react";
import { updateLocation, uploadAvatar } from "../api.js";
import { useAuth } from "../auth.jsx";
import LocationPicker from "./globe.jsx";
import gnome from "../assets/6501666.jpg";
import ChangePasswordForm from "./sessions/change_password.jsx";
import SessionsList from "./sessions/session_list.jsx";

function Profile() {
  // профиль уже загружен при входе: повторный запрос не нужен
  const { user, setUser } = useAuth();
  const [lat, setLat] = useState(user?.latitude ?? "");
  const [lon, setLon] = useState(user?.longitude ?? "");
  const [error, setError] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);

  const handlePick = useCallback((la, lo) => {
    setLat(la.toFixed(4));
    setLon(lo.toFixed(4));
  }, []);

  async function save(e) {
    e.preventDefault();
    try {
      await updateLocation(Number(lat), Number(lon));
      setError("");
      // запоминаем новые координаты, чтобы страница наблюдений их увидела
      setUser({ ...user, latitude: Number(lat), longitude: Number(lon) });
    } catch (err) {
      setError(err.status === 400 ? "Координаты вне диапазона" : err.message);
    }
  }

  async function saveAvatar(e) {
    e.preventDefault();
    setError("");
    if (!avatarFile) return setError("Выберите файл");
    try {
      const data = await uploadAvatar(avatarFile);
      setUser({ ...user, avatar_url: data.avatar_url });
      // очищаем поле выбора файла
      if (e.currentTarget !== null)
        e.currentTarget.reset();
      setAvatarFile(null);
    } catch (err) {
      setError(err.message);
    }
  }

  if (!user) return <p>Загрузка...</p>;

  return (
    <div>
      <h1>Astro Planner Profile</h1>
      <h2>Аватар</h2>
      <img src={user.avatar_url || gnome} alt="Аватар" width={100} height={100}/>
      <form onSubmit={saveAvatar}>
        <input type="file" accept="image/*"
          onChange={(e) => setAvatarFile(e.target.files[0])} />
        <button disabled={!avatarFile}>Загрузить аватар</button>
      </form>
      <p>{user.email} ({user.role})</p>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <p>
        Ваши координаты:{" "}
        {user.latitude != null && user.longitude != null
          ? `${user.latitude}, ${user.longitude}`
          : "не заданы"}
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
    </div>
  );
}

export default Profile;