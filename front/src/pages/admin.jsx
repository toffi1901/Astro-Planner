import { useState } from "react";
import { useNavigate } from "react-router";
import { changeUserRole, setUserBlocked, removeUserSessions } from "../api.js";
import { useAuth } from "../auth.jsx";

const ROLES = ["guest", "amateur", "student", "scientist", "admin"];

export default function Admin() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState("amateur");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function run(action, okText) {
    setMessage("");
    setError("");
    if (!userId.trim()) return setError("Введите id пользователя");
    try {
      await action(userId.trim());
      setMessage(okText);
      return true;
    } catch (e) {
      setError(e.status === 403 ? "Нет прав" : e.message);
    }
  }

  async function endSessions() {
    const self = userId.trim() === user?.id;
    if (self && !window.confirm("Это ваш id, вы выйдете из аккаунта. Продолжить?")) return;
    if (await run(removeUserSessions, "Все сессии завершены") && self) {
      await logout();
      navigate("/login");
    }
  }

  return (
    <div>
      <h1>Администрирование</h1>
      {error && <p style={{ color: "red" }}>{error}</p>}
      {message && <p style={{ color: "green" }}>{message}</p>}

      <input placeholder="id пользователя" value={userId}
        onChange={(e) => setUserId(e.target.value)} />

      <div>
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <button onClick={() => run((id) => changeUserRole(id, role), "Роль обновлена")}>
          Сменить роль
        </button>
      </div>

      <div>
        <button onClick={() => run((id) => setUserBlocked(id, true), "Пользователь заблокирован")}>
          Заблокировать
        </button>
        <button onClick={() => run((id) => setUserBlocked(id, false), "Пользователь разблокирован")}>
          Разблокировать
        </button>
      </div>

      <button onClick={endSessions}>Завершить все сессии</button>
    </div>
  );
}