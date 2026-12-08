import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router";
import { getSessions, removeSession, getCurrentJti } from "../../api.js";
import { useAuth } from "../../auth.jsx";

export default function SessionsList() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await getSessions();
      setSessions(Array.isArray(data) ? data : []);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function end(jti) {
    const isCurrent = jti === getCurrentJti();
    if (!window.confirm(isCurrent ? "Это текущая сессия, вы выйдете из аккаунта. Продолжить?" : "Завершить эту сессию?")) return;
    try {
      await removeSession(jti);
      if (isCurrent) {
        await logout();
        navigate("/login");
      } else {
        setSessions((s) => s.filter((x) => x.jti !== jti));
      }
    } catch (e) {
      setError(e.message);
    }
  }

  if (loading) return <p>Загрузка сессий...</p>;
  const currentJti = getCurrentJti();

  return (
    <div>
      <h2>Активные сессии</h2>
      {error && <p style={{ color: "red" }}>{error}</p>}
      {sessions.length === 0 ? <p>Нет активных сессий</p> : (
        <table>
          <thead>
            <tr><th>Создана</th><th>IP</th><th>Устройство</th><th></th></tr>
          </thead>
          <tbody>
            {sessions.map((s) => (
              <tr key={s.jti}>
                <td>{new Date(s.created_at).toLocaleString("ru-RU")}</td>
                <td>{s.ip_address}</td>
                <td>{s.user_agent}</td>
                <td>
                  {s.jti === currentJti && <b>текущая </b>}
                  <button onClick={() => end(s.jti)}>Завершить</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}