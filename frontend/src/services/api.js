function csrf() {
  return document.cookie
    .split("; ")
    .find((x) => x.startsWith("csrftoken="))
    ?.split("=")[1];
}

async function request(path, body) {
  const headers = { "X-CSRFToken": csrf() || "" };
  if (typeof body === "string") headers["Content-Type"] = "application/json";
  const res = await fetch(
    path,
    body ? { method: "POST", headers, body } : {},
  ).catch(() => {
    throw Error(
      "Sem conexão com o servidor. Confira o Django e tente novamente.",
    );
  });
  if (!res.headers.get("content-type")?.includes("json"))
    throw Error("Falha de comunicação. Atualize a página e tente novamente.");
  const data = await res.json();
  if (!res.ok) throw Object.assign(Error(data.erro), { status: res.status });
  return data;
}

export const api = (payload) =>
  request("/api/", payload && JSON.stringify(payload));
export const login = (form) => request("/api/entrar/", new FormData(form));
export const logout = () => request("/api/sair/", new FormData());
export const cadastrar = (tipo, form) =>
  request("/api/cadastro/" + tipo + "/", new FormData(form));
export const acessos = (payload) =>
  request("/api/administracao/", payload && JSON.stringify(payload));
export const agendar = (dados) =>
  request("/api/agenda/", new URLSearchParams(dados));
export const enviarFoto = (id, form) =>
  request("/api/retrato/" + id + "/", form);
export const enviarFotoAula = (dados) => {
  const form = new FormData();
  for (const [k, v] of Object.entries(dados))
    for (const item of [].concat(v)) form.append(k, item);
  return request("/api/aula-foto/", form);
};
