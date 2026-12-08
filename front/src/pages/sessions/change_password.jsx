import { useState } from "react";
import { useNavigate } from "react-router";
import { changePassword } from "../../api.js";
import { useAuth } from "../../auth.jsx";

export default function ChangePasswordForm() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (newPassword.length < 8) return setError("Новый пароль должен быть не короче 8 символов");
    if (newPassword !== repeat) return setError("Пароли не совпадают");
    if (newPassword === oldPassword) return setError("Новый пароль должен отличаться от старого");

    setBusy(true);
    try {
      await changePassword(oldPassword, newPassword);
      await logout();
      navigate("/login");
    } catch (err) {
      setError(err.status === 401 ? "Неверный старый пароль" : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <h2>Смена пароля</h2>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <input type="password" placeholder="Старый пароль" value={oldPassword}
        onChange={(e) => setOldPassword(e.target.value)} required />
      <input type="password" placeholder="Новый пароль" value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)} required />
      <input type="password" placeholder="Повторите новый пароль" value={repeat}
        onChange={(e) => setRepeat(e.target.value)} required />
      <button disabled={busy}>Сменить пароль</button>
    </form>
  );
}