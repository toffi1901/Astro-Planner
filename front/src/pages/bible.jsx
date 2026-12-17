import { useState } from "react";
import { getBible, query } from "../api.js";

// found: object with keys {id, name, type, description, image_url}
function FilesTable({datal}) {
  return (
    <table>
      <thead>
        <tr>
          <th>Имя</th>
          <th>Тип файла</th>
          <th>Описание</th>
          <th>Открыть</th>
        </tr>
      </thead>

      <tbody>
        {datal.map((row) => {
          return (
          <tr key={row.id}>
            <td>{row.name}</td>
            <td>{row.type}</td>
            <td>{row.description}</td>
            <td>
              {row.image_url ? (
                <a href={row.image_url} target="_blank" rel="noreferrer">
                  Открыть
                </a>
              ) : (
                "Ссылка отсутствует"
              )}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default function Bible() {
  const [datal, setData] = useState(null);
  const ENDPOINT = '/files/upload';

  async function clickHandler() {
    const res = await getBible();
    setData(res);
  }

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
      <p>Доступные файлы</p>
      { datal ? (
        <FilesTable datal={datal} />
      ) : (
        <>
          <p>Данных нема</p>
          <button onClick={clickHandler}>Get Data</button>
        </>
      )}
    </div>
  );
}