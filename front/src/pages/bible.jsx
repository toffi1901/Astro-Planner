import { useState } from "react";
import { useNavigate } from "react-router";
import { getBible } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function Bible() {
  const [datal, setData] = useState(null);

  const ENDPOINT = '/celestial-objects';

function FileUploadForm() {
  const [status, setStatus] = useState("idle");

  async function submit(e) {
    e.preventDefault();
    setStatus("sending");
    const form = new FormData(e.currentTarget);
    const res = await fetch(ENDPOINT, { method: "POST", body: form });
    setStatus(res.ok ? "ok" : "error");
  }

  if (status === "ok") return <p>Thanks - your file was uploaded.</p>;

  return (
    <form onSubmit={submit} encType="multipart/form-data">
      <input type="hidden" name="access_key" value="YOUR_ACCESS_KEY_HERE" />
      <input name="name" placeholder="Name" required />
      <input type="email" name="email" placeholder="Email" required />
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