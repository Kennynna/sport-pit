/** Скринридер узнаёт об обязательном поле из атрибута `required`, поэтому звёздочка только для глаз. */
export function RequiredMark() {
  return <span className="required-mark" aria-hidden>*</span>;
}
