"use client";

import "./workspace.css";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CategoryManager } from "./category-manager";
import { ProductForm } from "./product-form";
import { firstPage, ProductTable } from "./product-table";
import { errorText, type AdminCatalog, type AdminProduct, type AdminRequest } from "./types";

type View = { name: "products" } | { name: "categories" } | { name: "product"; product?: AdminProduct };

async function send<T>(token: string, path: string, method = "GET", body?: unknown): Promise<{ status: number; data: T }> {
  const upload = body instanceof FormData;
  const response = await fetch(`/api/${path}`, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(!upload && { "Content-Type": "application/json" }) },
    body: upload ? body : body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => { throw new Error("Нет связи с сервером. Проверьте соединение и попробуйте ещё раз."); });
  const data = await response.json().catch(() => { throw new Error(`Сервис каталога вернул некорректный ответ (HTTP ${response.status}). Попробуйте ещё раз.`); });
  return { status: response.status, data };
}

export default function Editor() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [catalog, setCatalog] = useState<AdminCatalog>();
  const [view, setView] = useState<View>({ name: "products" });
  const [filter, setFilter] = useState(firstPage);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function logout(reason = "") {
    setToken("");
    setCatalog(undefined);
    setView({ name: "products" });
    setMessage(reason);
  }

  const request: AdminRequest = async <T,>(path: string, method?: string, body?: unknown) => {
    const { status, data } = await send<T & { message?: string }>(token, path, method, body);
    if (status === 401) {
      logout("Сессия закончилась. Войдите ещё раз.");
      throw new Error("Сессия закончилась");
    }
    if (status >= 400) throw new Error(data.message || "Ошибка запроса");
    return data;
  };

  /** После изменений обновляет данные админки и меню разделов в шапке сайта. */
  async function reload() {
    setCatalog(await request<AdminCatalog>("admin/catalog"));
    router.refresh();
  }

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const session = await send<{ token?: string; message?: string }>("", "auth/login", "POST", Object.fromEntries(new FormData(event.currentTarget)));
      if (!session.data.token) throw new Error(session.data.message || "Не удалось войти");
      const loaded = await send<AdminCatalog & { message?: string }>(session.data.token, "admin/catalog");
      if (loaded.status >= 400) throw new Error(loaded.data.message || "Не удалось загрузить каталог");
      setCatalog(loaded.data);
      setToken(session.data.token);
    } catch (error) {
      setMessage(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  function show(next: View, text = "") {
    setView(next);
    setMessage(text);
  }

  if (!catalog) return <div className="container inner-page admin-work">
    <h1>Вход</h1>
    <form className="admin-panel" onSubmit={login}>
      <label>Логин <input name="login" autoComplete="username" required /></label>
      <label>Пароль <input name="password" type="password" autoComplete="current-password" required /></label>
      <button disabled={busy} className="button button-primary">{busy ? "Подождите…" : "Войти"}</button>
      <p role="status">{message}</p>
    </form>
  </div>;

  if (view.name === "product") return <div className="container inner-page admin-work">
    <ProductForm
      key={view.product?.slug ?? "new"}
      product={view.product}
      catalog={catalog}
      request={request}
      reload={reload}
      onClose={(text) => show({ name: "products" }, text)}
      onLogout={() => logout()}
    />
  </div>;

  return <div className="container inner-page admin-work">
    <nav className="admin-tabs" aria-label="Разделы админки">
      <button type="button" aria-current={view.name === "products" ? "page" : undefined} onClick={() => show({ name: "products" })}>Товары</button>
      <button type="button" aria-current={view.name === "categories" ? "page" : undefined} onClick={() => show({ name: "categories" })}>Категории</button>
      <button type="button" className="admin-logout" onClick={() => logout()}>Выйти</button>
    </nav>
    {view.name === "categories"
      ? <CategoryManager catalog={catalog} request={request} reload={reload} notify={setMessage} />
      : <ProductTable catalog={catalog} filter={filter} onFilter={setFilter} request={request} reload={reload} notify={setMessage} onOpen={(product) => show({ name: "product", product })} />}
    <p className="admin-message" role="status">{message}</p>
  </div>;
}
