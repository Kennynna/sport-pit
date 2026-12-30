"use client";

import { Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { RequiredMark } from "./required-mark";
import { errorText, type AdminCatalog, type AdminCategory, type AdminProduct, type AdminRequest, type Measure } from "./types";

const fresh: AdminProduct = { images: [], category: "", slug: "", title: "", brand: "", description: "", price: null, sale_price: null, form: "порошок", active: true, attributes: {} };
const textFields = [["title", "Название"], ["brand", "Бренд"], ["description", "Описание"], ["price", "Цена"], ["sale_price", "Цена со скидкой"]] as const;
const requiredText = ["title", "brand"];
const maxPhoto = 5 * 1024 * 1024;

function PendingPhoto({ file, primary, remove }: { file: File; primary: boolean; remove: () => void }) {
  const preview = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const src = URL.createObjectURL(file);
    if (preview.current) preview.current.src = src;
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return <figure>
    {/* eslint-disable-next-line @next/next/no-img-element -- локальный файл до загрузки */}
    <img ref={preview} alt={file.name} />
    <figcaption>{primary ? "Главное · " : ""}К загрузке</figcaption>
    <button type="button" onClick={remove}>Убрать</button>
  </figure>;
}

export function ProductForm({ product, catalog, request, reload, onClose, onLogout }: {
  product?: AdminProduct;
  catalog: AdminCatalog;
  request: AdminRequest;
  reload: () => Promise<void>;
  onClose: (message?: string) => void;
  onLogout: () => void;
}) {
  const [draft, setDraft] = useState(product ?? fresh);
  const [files, setFiles] = useState<File[]>([]);
  const [categories, setCategories] = useState(catalog.categories);
  const [categoryName, setCategoryName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<{ photo?: string } | null>(null);

  const set = (change: Partial<AdminProduct>) => setDraft((current) => ({ ...current, ...change }));
  // Адрес даёт сервер при первом сохранении. С этого момента товар существует, и повтор загрузки фото не создаст второй.
  const saved = draft.slug !== "";
  const address = (slug = draft.slug) => `admin/products/${encodeURIComponent(slug)}`;

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try { await action(); } catch (error) { setMessage(errorText(error)); } finally { setBusy(false); }
  }

  const save = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      const price = (value: AdminProduct["price"]) => value === null || value === "" ? null : Number(value);
      const { slug } = await request<{ slug: string }>(saved ? address() : "admin/products", saved ? "PATCH" : "POST", {
        ...draft,
        price: price(draft.price),
        sale_price: price(draft.sale_price),
        attributes: Object.fromEntries(Object.entries(draft.attributes).map(([key, value]) => [key, typeof value === "string" ? value : { ...value, value: Number(value.value) }])),
      });
      set({ slug });
      for (const file of files) {
        const body = new FormData();
        body.append("photo", file);
        const { url } = await request<{ url: string }>(`${address(slug)}/photos`, "POST", body)
          .catch((error) => { throw new Error(`Товар сохранён. Не удалось загрузить ${file.name}: ${errorText(error)}`); });
        setDraft((current) => ({ ...current, images: [...current.images, url] }));
        setFiles((current) => current.slice(1));
      }
      await reload();
      onClose("Товар сохранён");
    });
  };

  const remove = () => void run(async () => {
    if (confirming?.photo) {
      const url = confirming.photo;
      await request(`${address()}/photos`, "DELETE", { url });
      setDraft((current) => ({ ...current, images: current.images.filter((image) => image !== url) }));
      setConfirming(null);
      return;
    }
    if (!saved) return onClose("Черновик товара удалён");
    await request(address(), "DELETE");
    await reload();
    onClose(`Товар «${draft.title}» удалён`);
  });

  const createCategory = () => void run(async () => {
    const created = await request<AdminCategory>("admin/categories", "POST", { name: categoryName });
    setCategories((current) => [...current, created]);
    set({ category: created.slug });
    setCategoryName("");
    setMessage("Категория создана и выбрана");
  });

  return <>
    <h1>{saved ? "Редактирование товара" : "Новый товар"}</h1>
    <form className="admin-panel" onSubmit={save}>
      <button type="button" disabled={busy} onClick={() => void run(async () => { await reload(); onClose(); })}>К списку товаров</button>
      <p className="required-hint"><RequiredMark /> — обязательные поля</p>

      <fieldset className="field-grid" disabled={busy}><legend>Основные сведения</legend>
        {textFields.map(([key, label]) => <label key={key}>{label}{requiredText.includes(key) && <RequiredMark />} <input
          value={draft[key] ?? ""}
          required={requiredText.includes(key)}
          type={key.includes("price") ? "number" : "text"}
          step="0.01"
          min="0"
          onChange={(event) => set({ [key]: event.target.value })}
        /></label>)}
      </fieldset>

      <fieldset className="field-grid" disabled={busy}><legend>Категория и форма</legend>
        <label>Категория<RequiredMark /> <select required value={draft.category} onChange={(event) => set({ category: event.target.value })}>
          <option value="">Выберите категорию</option>
          {categories.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
        </select></label>
        <details><summary>Создать категорию</summary>
          <label>Название категории <input maxLength={120} value={categoryName} onChange={(event) => setCategoryName(event.target.value)} /></label>
          <button type="button" disabled={busy || !categoryName.trim()} onClick={createCategory}>Создать и выбрать</button>
        </details>
        <label>Форма{!saved && <RequiredMark />} <select required={!saved} value={draft.form || ""} onChange={(event) => set({ form: event.target.value })}>
          <option value="">Выберите форму</option>
          {catalog.forms.map((form) => <option key={form}>{form}</option>)}
        </select></label>
      </fieldset>

      <fieldset disabled={busy}><legend>Фотографии</legend>
        <div className="admin-photos">
          {draft.images.map((url, index) => <figure key={url}>
            {/* eslint-disable-next-line @next/next/no-img-element -- фото отдаёт API, размер миниатюры фиксирован */}
            <img src={url} alt={draft.title} />
            <figcaption>{index === 0 ? "Главное фото" : `Фото ${index + 1}`}</figcaption>
            <button type="button" onClick={() => { setMessage(""); setConfirming({ photo: url }); }}>Удалить</button>
          </figure>)}
          {files.map((file, index) => <PendingPhoto key={file.name + index} file={file} primary={!draft.images.length && index === 0} remove={() => setFiles(files.filter((_, other) => index !== other))} />)}
        </div>
        <label>Добавить фото · JPEG, PNG, WebP до 5 МБ<input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(event) => {
          const added = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (added.some((file) => file.size > maxPhoto)) setMessage("Максимальный размер фотографии — 5 МБ");
          else setFiles((current) => [...current, ...added]);
        }} /></label>
      </fieldset>

      <fieldset className="field-grid" disabled={busy}><legend>Характеристики</legend>
        {Object.entries(catalog.fields).map(([key, field]) => {
          const value = draft.attributes[key];
          const change = (next: string | Measure) => set({ attributes: { ...draft.attributes, [key]: next } });
          return <div key={key}>
            <label><input type="checkbox" checked={value !== undefined} onChange={(event) => {
              if (event.target.checked) return change(field.units ? { value: "", unit: field.units[0] } : "");
              const attributes = { ...draft.attributes };
              delete attributes[key];
              set({ attributes });
            }} /> <span>{field.label}{value !== undefined && <RequiredMark />}{field.suggest.includes(draft.form) ? " · рекомендуется" : ""}</span></label>
            {typeof value === "string"
              ? <input aria-label={field.label} pattern=".*\S.*" required value={value} onChange={(event) => change(event.target.value)} />
              : value && <>
                <input aria-label={field.label} type="number" step={field.integer ? 1 : "any"} min={field.zero ? 0 : field.integer ? 1 : 0.000001} required value={value.value} onChange={(event) => change({ ...value, value: event.target.value })} />
                <select aria-label="Единица" value={value.unit} onChange={(event) => change({ ...value, unit: event.target.value })}>{field.units?.map((unit) => <option key={unit}>{unit}</option>)}</select>
              </>}
          </div>;
        })}
      </fieldset>

      <fieldset disabled={busy}><legend>Видимость</legend>
        <label><input type="checkbox" checked={draft.active} onChange={(event) => set({ active: event.target.checked })} /> Активный товар</label>
      </fieldset>

      <div className="form-actions">
        <button disabled={busy} className="button button-primary">{busy ? "Подождите…" : "Сохранить товар"}</button>
        <button type="button" disabled={busy} className="button button-danger" onClick={() => { setMessage(""); setConfirming({}); }}><Trash2 size={18} aria-hidden /> Удалить товар</button>
        <button type="button" className="admin-logout" onClick={onLogout}>Выйти</button>
      </div>
      <p role="status">{confirming ? "" : message}</p>
    </form>
    <ConfirmDialog
      open={confirming !== null}
      title={confirming?.photo ? "Удалить фотографию?" : "Удалить товар?"}
      confirmLabel={confirming?.photo ? "Удалить фото" : "Удалить товар"}
      busy={busy}
      error={message}
      onConfirm={remove}
      onCancel={() => setConfirming(null)}
    >
      <p>{confirming?.photo ? "Фото удалится сразу, без сохранения товара."
        : saved ? `«${product?.title ?? draft.title}» исчезнет из каталога и из корзин покупателей. Восстановить товар не получится.`
        : "Товар ещё не сохранён. Всё, что введено в форме, пропадёт."}</p>
    </ConfirmDialog>
  </>;
}
