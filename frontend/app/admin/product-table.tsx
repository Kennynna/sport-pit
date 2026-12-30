"use client";

import { Package, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { formatPrice } from "@/lib/products";
import { errorText, packLabel, type AdminCatalog, type AdminProduct, type AdminRequest } from "./types";

export const firstPage = { search: "", category: "", page: 0 };
type Filter = typeof firstPage;
const pageSize = 20;

export function ProductTable({ catalog, filter, onFilter, request, reload, notify, onOpen }: {
  catalog: AdminCatalog;
  filter: Filter;
  onFilter: (filter: Filter) => void;
  request: AdminRequest;
  reload: () => Promise<void>;
  notify: (text: string) => void;
  onOpen: (product?: AdminProduct) => void;
}) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const names = new Map(catalog.categories.map(({ slug, name }) => [slug, name]));
  // Категорию из фильтра могли удалить в соседнем разделе.
  const category = names.has(filter.category) ? filter.category : "";
  const query = filter.search.trim().toLowerCase();
  const visible = catalog.products.filter((product) => (!category || product.category === category)
    && `${product.title} ${product.brand} ${product.slug} ${packLabel(product)}`.toLowerCase().includes(query));
  const pages = Math.max(1, Math.ceil(visible.length / pageSize));
  const page = Math.min(filter.page, pages - 1);
  const rows = visible.slice(page * pageSize, (page + 1) * pageSize);
  const chosenHere = rows.filter(({ slug }) => chosen.includes(slug)).length;

  /** Новый отбор сбрасывает выбор, чтобы не удалить товары, которых не видно. */
  function narrow(change: Partial<Filter>) {
    onFilter({ ...filter, category, page: 0, ...change });
    setChosen([]);
  }

  function togglePage(checked: boolean) {
    const slugs = rows.map(({ slug }) => slug);
    setChosen((current) => checked ? [...new Set([...current, ...slugs])] : current.filter((slug) => !slugs.includes(slug)));
  }

  async function removeChosen() {
    setBusy(true);
    setError("");
    try {
      const { deleted } = await request<{ deleted: number }>("admin/products", "DELETE", { slugs: chosen });
      setChosen([]);
      setConfirming(false);
      notify(`Удалено товаров: ${deleted}`);
      await reload();
    } catch (failure) {
      setError(errorText(failure));
      notify(errorText(failure));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <header>
      <div><h1>Товары</h1><p>{catalog.products.length} позиций в каталоге</p></div>
      <button type="button" className="button button-primary" onClick={() => onOpen()}><Plus size={18} aria-hidden /> Добавить товар</button>
    </header>
    <section className="admin-panel">
      <div className="admin-filters">
        <label>Поиск по каталогу<input type="search" value={filter.search} placeholder="Название или бренд" onChange={(event) => narrow({ search: event.target.value })} /></label>
        <label>Категория<select value={category} onChange={(event) => narrow({ category: event.target.value })}>
          <option value="">Все категории</option>
          {catalog.categories.map(({ slug, name, products }) => <option key={slug} value={slug}>{name} ({products})</option>)}
        </select></label>
      </div>
      <div className="admin-selection">
        <span>Найдено: {visible.length}</span>
        {chosen.length > 0 && <>
          <span>Выбрано: {chosen.length}</span>
          <button type="button" className="button-danger" onClick={() => { setError(""); setConfirming(true); }}><Trash2 size={17} aria-hidden /> Удалить выбранные</button>
          <button type="button" onClick={() => setChosen([])}>Снять выбор</button>
        </>}
      </div>
      {rows.length > 0 && <div className="table-scroll"><table className="product-table">
        <thead><tr>
          <th className="cell-check"><label className="check"><input
            type="checkbox"
            checked={chosenHere === rows.length}
            ref={(box) => { if (box) box.indeterminate = chosenHere > 0 && chosenHere < rows.length; }}
            onChange={(event) => togglePage(event.target.checked)}
          /><span>Выбрать все на странице</span></label></th>
          <th>Товар</th><th>Категория</th><th className="admin-price">Цена</th><th>Видимость</th><th><span className="visually-hidden">Действия</span></th>
        </tr></thead>
        <tbody>{rows.map((product) => <tr key={product.slug}>
          <td className="cell-check"><label className="check"><input
            type="checkbox"
            checked={chosen.includes(product.slug)}
            onChange={(event) => setChosen(event.target.checked ? [...chosen, product.slug] : chosen.filter((slug) => slug !== product.slug))}
          /><span>Выбрать: {product.title}</span></label></td>
          <td className="cell-item"><div className="admin-item">
            {/* eslint-disable-next-line @next/next/no-img-element -- фото отдаёт API, размер миниатюры фиксирован */}
            {product.images[0] ? <img src={product.images[0]} alt="" /> : <Package aria-hidden />}
            <div><strong>{product.title}</strong><small>{[product.brand, packLabel(product)].filter(Boolean).join(" · ")}</small></div>
          </div></td>
          <td className="cell-category">{names.get(product.category) ?? "Без категории"}</td>
          <td className="admin-price">{product.price === null ? "По запросу" : formatPrice(Number(product.sale_price ?? product.price))}</td>
          <td className="cell-visibility"><span className="visibility" data-active={product.active}>{product.active ? "Активен" : "Скрыт"}</span></td>
          <td className="cell-edit"><button type="button" aria-label={`Редактировать ${product.title}`} onClick={() => onOpen(product)}><Pencil size={17} aria-hidden /></button></td>
        </tr>)}</tbody>
      </table></div>}
      {!rows.length && <div className="no-results">
        <p>{query || category ? "По этому запросу товаров нет" : "Каталог пуст"}</p>
        <button type="button" onClick={() => query || category ? narrow(firstPage) : onOpen()}>{query || category ? "Сбросить фильтры" : "Добавить товар"}</button>
      </div>}
      <footer>
        <button type="button" disabled={!page} onClick={() => onFilter({ ...filter, page: page - 1 })}>Назад</button>
        {page + 1} / {pages}
        <button type="button" disabled={page + 1 >= pages} onClick={() => onFilter({ ...filter, page: page + 1 })}>Далее</button>
      </footer>
    </section>
    <ConfirmDialog open={confirming} title="Удалить выбранные товары?" confirmLabel="Удалить товары" busy={busy} error={error} onConfirm={() => void removeChosen()} onCancel={() => setConfirming(false)}>
      <p>Будет удалено товаров: <strong>{chosen.length}</strong>. Их фотографии тоже удалятся. Восстановить товары не получится.</p>
    </ConfirmDialog>
  </>;
}
