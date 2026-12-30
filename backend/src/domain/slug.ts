const letters: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
  с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

/** Адрес страницы из названия: «Для сна и отдыха» → `dlya-sna-i-otdyha`. Пустая строка, если в названии нет букв и цифр. */
export function slugify(name: string) {
  return name.normalize("NFC").toLowerCase().replace(/[а-яё]/g, (letter) => letters[letter]).replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 120).replace(/-$/, "");
}
