"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { RequiredMark } from "./required-mark";
import { errorText, type AdminCatalog, type AdminCategory, type AdminRequest } from "./types";

export function CategoryManager({ catalog, request, reload, notify }: {
  catalog: AdminCatalog;
  request: AdminRequest;
  reload: () => Promise<void>;
  notify: (text: string) => void;
}) {
  const [draftName, setDraftName] = useState("");
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const target = catalog.categories.find(({ slug }) => slug === removing);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    notify("");
    try { await action(); } catch (failure) { setError(errorText(failure)); } finally { setBusy(false); }
  }

  function edit(category: AdminCategory | null) {
    setEditing(category);
    setDraftName(category?.name ?? "");
    setError("");
    if (category) nameInput.current?.focus();
  }

  function save(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const { name } = editing
        ? await request<AdminCategory>(`admin/categories/${encodeURIComponent(editing.slug)}`, "PATCH", { name: draftName })
        : await request<AdminCategory>("admin/categories", "POST", { name: draftName });
      edit(null);
      await reload();
      notify(editing ? `Категория «${name}» сохранена` : `Категория «${name}» создана`);
    });
  }

  /** Перед подтверждением перечитываем данные, чтобы показать актуальное число товаров. */
  const askRemoval = (slug: string) => void run(async () => { await reload(); setRemoving(slug); });

  const remove = () => void run(async () => {
    if (!target) return;
    const { deletedProducts } = await request<{ deletedProducts: number }>(`admin/categories/${encodeURIComponent(target.slug)}`, "DELETE");
    if (editing?.slug === target.slug) edit(null);
    setRemoving(null);
    await reload();
    notify(`Категория «${target.name}» удалена. Удалено товаров: ${deletedProducts}`);
  });

  return <>
    <header><div><h1>Категории</h1><p>{catalog.categories.length} разделов в каталоге</p></div></header>
    <form className="admin-panel category-form" onSubmit={save}>
      <h2>{editing ? "Редактирование категории" : "Новая категория"}</h2>
      <label>Название<RequiredMark /><input ref={nameInput} required maxLength={120} value={draftName} onChange={(event) => setDraftName(event.target.value)} /></label>
      <div className="form-actions">
        <button className="button button-primary" disabled={busy}>{busy && !removing ? "Подождите…" : editing ? "Сохранить" : "Создать категорию"}</button>
        {editing && <button type="button" className="button" disabled={busy} onClick={() => edit(null)}>Отмена</button>}
      </div>
      {error && !removing && <p className="form-error" role="alert">{error}</p>}
    </form>
    <section className="admin-panel">
      {catalog.categories.length ? <table className="category-table">
        <thead><tr><th>Название</th><th className="admin-price">Товаров</th><th><span className="visually-hidden">Действия</span></th></tr></thead>
        <tbody>{catalog.categories.map((category) => <tr key={category.slug}>
          <td><strong>{category.name}</strong></td>
          <td className="admin-price"><span className="cell-label">Товаров: </span>{category.products}</td>
          <td><div className="row-actions">
            <button type="button" disabled={busy} aria-label={`Редактировать категорию ${category.name}`} onClick={() => edit(category)}><Pencil size={17} aria-hidden /></button>
            <button type="button" disabled={busy} className="button-danger" aria-label={`Удалить категорию ${category.name}`} onClick={() => askRemoval(category.slug)}><Trash2 size={17} aria-hidden /></button>
          </div></td>
        </tr>)}</tbody>
      </table> : <p className="no-results">Категорий пока нет. Создайте первую в форме выше.</p>}
    </section>
    <ConfirmDialog open={Boolean(target)} title={target ? `Удалить «${target.name}»?` : ""} confirmLabel="Удалить категорию и товары" busy={busy} error={error} onConfirm={remove} onCancel={() => { setRemoving(null); setError(""); }}>
      <p>Вы действительно хотите удалить эту категорию? Все товары, связанные с данной категорией, также будут удалены без возможности восстановления.</p>
      <p>Будет удалено товаров: <strong>{target?.products}</strong></p>
    </ConfirmDialog>
  </>;
}
