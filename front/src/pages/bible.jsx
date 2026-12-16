import { useState } from "react";
import { useNavigate } from "react-router";
import { getBible, query } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function Bible() {
  const [datal, setData] = useState(null);

  const ENDPOINT = '/files/upload';
  function FileUploadForm() {
    const [status, setStatus] = useState("idle");

    async function submit(e) {
      e.preventDefault();
      setStatus("sending");
      const form = new FormData(e.currentTarget);
      const res = await query(ENDPOINT, { method: "POST", body: form });
      setStatus(res.ok ? "ok" : "error");
  }

  if (status === "ok") return <p>Файл загружен!</p>;

  return (
    <form onSubmit={submit} encType="multipart/form-data">
      <input type="file" name="file" required />
      <button type="submit" disabled={status === "sending"}>Upload</button>
    </form>
  );
}
  return (
    <div>
      <h1>Здесь будет справка о спутниках</h1>
      <p>
        ...Или возможность загрузить свой файлик
      </p>
      <FileUploadForm></FileUploadForm>
      
    </div>
  );
}