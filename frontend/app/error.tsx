"use client";

import { RotateCw } from "lucide-react";
import { useEffect } from "react";

export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <div className="container inner-page">
    <div className="empty-state" role="alert">
      <h1 className="error-title">Каталог временно недоступен</h1>
      <p>Попробуйте обновить страницу через минуту.</p>
      <button className="button button-primary" type="button" onClick={() => retry()}><RotateCw size={18} aria-hidden /> Повторить</button>
    </div>
  </div>;
}
