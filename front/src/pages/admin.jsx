import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router";
import { changeUserRole, setUserBlocked, removeUserSessions, getUsers } from "../api.js";
import { useAuth } from "../auth.jsx";

const ROLES = ["guest", "amateur", "student", "scientist", "admin"];

export default function Admin() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState("amateur");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // список пользователей: целиком или по части почты
  const loadUsers = useCallback(async (query) => {
    try {
      const data = await getUsers(query.trim());
      setUsers(Array.isArray(data) ? data : []);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { loadUsers(""); }, [loadUsers]);

  function findUsers(e) {
    e.preventDefault();
    setUserId("");
    loadUsers(search);
  }

  function selectUser(u) {
    setUserId(u.user_id);
    setRole(u.role);
    setMessage("");
    setError("");
  }

  // свой аккаунт нельзя лишить прав или заблокировать: иначе администратор потеряет доступ
  const self = userId !== "" && userId === user?.id;

  async function run(action, okText) {
    setMessage("");
    setError("");
    if (!userId) return setError("Выберите пользователя");
    try {
      await action(userId);
      setMessage(okText);
      // роль или блокировка могли измениться, поэтому обновляем таблицу
      await loadUsers(search);
      return true;
    } catch (e) {
      setError(e.status === 403 ? "Нет прав" : e.message);
    }
  }

  async function endSessions() {
    if (!userId) return setError("Выберите пользователя");
    if (self && !window.confirm("Это ваш аккаунт, вы выйдете из системы. Продолжить?")) return;
    if (await run(removeUserSessions, "Все сессии завершены") && self) {
      await logout();
      navigate("/login");
    }
  }

  const selected = users.find((u) => u.user_id === userId);

  return (
    <div>
      <h1>Администрирование</h1>
      {error && <p style={{ color: "red" }}>{error}</p>}
      {message && <p style={{ color: "green" }}>{message}</p>}

      <form onSubmit={findUsers}>
        <input placeholder="Почта" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button>Найти</button>
      </form>

      <h2>Пользователи</h2>
      {users.length === 0 ? (
        <p>Пользователи не найдены</p>
      ) : (
        <table>
          <thead>
            <tr><th></th><th>Почта</th><th>Роль</th><th>Статус</th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.user_id}>
                <td>
                  <input type="radio" name="user"
                    checked={userId === u.user_id}
                    onChange={() => selectUser(u)} />
                </td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>{u.is_blocked ? "заблокирован" : "активен"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>Действия</h2>
      <p>Выбран: {selected ? selected.email : "никто"}</p>

      <div>
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <button disabled={!selected || self} onClick={() => run((id) => changeUserRole(id, role), "Роль обновлена")}>
          Сменить роль
        </button>
      </div>

      <div>
        <button disabled={!selected || self} onClick={() => run((id) => setUserBlocked(id, true), "Пользователь заблокирован")}>
          Заблокировать
        </button>
        <button disabled={!selected || self} onClick={() => run((id) => setUserBlocked(id, false), "Пользователь разблокирован")}>
          Разблокировать
        </button>
      </div>

      <button disabled={!selected} onClick={endSessions}>Завершить все сессии</button>

      {self && <p>Это ваш аккаунт: для него отключены смена роли и блокировка.</p>}
    </div>
  );
}
