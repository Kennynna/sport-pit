"""Generate storefront data from the two original FitHouse XLS workbooks."""

import argparse
import json
import re
import unicodedata
from collections import Counter
from pathlib import Path

import xlrd

DATA = Path(__file__).resolve().parents[1] / "data"
FOOD = re.compile(
    r"батонч|печень|вафл|панкейк|пирожн|десерт|конфет|чипс|сухарик|хлебц|мюсли|"
    r"макарон|каша|драже|шоколад(?:\s+с\s+|\s+молоч)|молочный шоколад|"
    r"арахисов\w* паст|орехов\w* паст|эпимедиумная паста|безалкогольный|"
    r"vitamin water|energy drink|protein (?:bar|cookies?|chips)|ready.to.drink|"
    r"flavo[u]?r drops|\bsyrup\b|\bpancake\b|\bgranola\b|\binstant coffee\b|\bтун[её]ц\b"
)
ACCESSORY = re.compile(r"шейкер|бутылк|бочек|\bshaker\b|\bbottle\b|\bt-shirt\b|футболк|перчатки|эспандер|скакалк|jump rope|waist trimmer|sweet sweat")
REVIEW = re.compile(
    r"\b(?:vial|inject\w*|gonadotrop\w*|semaglut\w*|tirzepat\w*|retatrut\w*|"
    r"tadalafil|sildenafil|vidalista|sarm\w*|ostarine|ligandrol|cardarine|ibutamoren|"
    r"andarine|enclomiphene|clomiphene|tamoxifen|oxandrolone|anastrozole|"
    r"dmaa|dmha|ephedr\w*|yohimb\w*|dhea|phenibut)\b|"
    r"bpc[ -]?157|tb[ -]?500|ghk[ -]?cu|mots[ -]?c|semax|selank|"
    r"инъекц|семаглутид|тирзепатид|тадалафил|силденафил"
)
RULES = [
    ("gainers", "mass", r"gainer|gainabolic|гейнер|mass gaint|serious mass|mutant mass|ultra mass|mass pro|mass core|core mass|game changer mass|atomic mass|mass xxl|mass bolic|anabolic mass"),
    ("protein", "isolate", r"\bisolate\b|\biso 100\b|изолят|\bgold iso\b|anabolic iso|\bisotope\b"),
    ("protein", "hydro", r"shadowhey hydroly|anabolic prime pro.*hydroly|гидролизат"),
    ("protein", "plant", r"(?:vegan|plant|pea|soy|rice) protein|растительн\w* протеин"),
    ("protein", "casein", r"casein|казеин"),
    ("protein", "whey", r"\bwhey\b|shadowhey|\bgold standard\b|сывороточн|\bisolate\b|\biso whe[yx]|\biso 100\b"),
    ("protein", "blends", r"protein complex|protein blend|anabolic pro-blend|proteins?\b|протеин"),
    ("creatine", "monohydrate", r"monohydrate|моногидрат"),
    ("creatine", "complexes", r"creatine|креатин|crea-fast|crea-up|crea x|anabolic crea|crea/max|kre-alkalyn|tcm 1100"),
    ("joints", "collagen", r"collagen|kolagen|collaregen|коллаген"),
    ("joints", "complexes", r"glucosamine|chondroitin|глюкозамин|хондроитин|animal flex|mega flex|flex xplode|joint|\bmsm\b|curcumin|куркумин"),
    ("bcaa", "electrolytes", r"\bbcaa\b.*electrolyte"),
    ("bcaa", "classic", r"\bbcaa\b"),
    ("donors", "arginine", r"arginin|аргинин|aakg|\bakg\b|argipower"),
    ("amino", "eaa", r"\beaa\b"),
    ("amino", "single", r"glutamin|citrullin|gluta pure|alanine|taurine|tyrosine|lysine|tryptophan|theanine|гл[ую]тамин|цитруллин|аланин|таурин|тирозин|\bhmb\b"),
    ("amino", "complexes", r"\bamino\b|аминокислот"),
    ("preworkout", None, r"pre[ -]?workout|предтрен|\bpump\b|\babe\b|psychotic|esp extreme|shotgun|blood\s*&\s*guts|scatterbrain|skull crusher|r-weiler"),
    ("carnitine", "acetyl", r"acetyl.*carnitine|ацетил.*карнитин"),
    ("carnitine", None, r"carnitine|карнитин"),
    ("weight", "complexes", r"fat burn|жиросжиг|slim complex|ripped|hydroxycut|lipo 6|thermo speed|\bcla\b"),
    ("hydration", "isotonic", r"isotonic|изотоник|electrolyte|электролит|hydration"),
    ("energy", "gels", r"energy gel|энергетический гель"),
    ("energy", "stimulants", r"caffeine|кофеин|guarana|гуаран"),
    ("vitamins", "omega", r"omega|омега|fish oil|рыбий жир|krill oil"),
    ("vitamins", "minerals", r"magnesium|calcium|zinc|chel(?:ated)? iron|\bzma\b|selenium|chromium|potassium|iodin|iodone|chela-mag|ultra mag|mineral complex|heme-plex|\bselen\b|магни|кальци|цинк|железо|селен"),
    ("vitamins", "complexes", r"vitamin|витамин|multivit|animal pak|mega pack|folic acid|niacinamide|opt[i-]*men|opt[i-]*women|multi pro|\bwomen.s multi\b|opt[i-]*[ -]+wom[ae]n|opt[i-]*[ -]+m[ae]n|daily vits|kid vits|\bd3\s*\+\s*k2|vitamin|hit pack complex|b-complex|vita-min|gold.?vit"),
    ("wellness", "daily", r"biotin|биотин|coen[ z]+[yz]me|coq[ -]?10|\bq10\b|coenzyme|5-htp|lecithin|лецитин|probiotic|пробиотик|antioxidant|alpha lipoic"),
    ("testosterone", None, r"testosterone booster|ecdysterone|экдистерон|tribusteron|testoxeed|testoboost|t-booster"),
    ("wellness", "botanicals", r"ashwagandha|berberine|\bmaca\b|tribulus|tongkat|chlorophyll|chloropyll|inositol|melatonin|lion.s mane|rhodiola|spirulina|ginkgo|valerian|silymarin|astragalus"),
]
RULES = [(category, child, re.compile(pattern)) for category, child, pattern in RULES]
PACK = re.compile(r"\b\d[\d.,]*\s*(?:kg|кг|g|гр|г|ml|мл|litre|lb|oz)\b", re.I)
FORM = re.compile(r"\b(capsules?|vcaps|caps|softgels?|tablets?|tabs|powder|капсул\w*|таблет\w*|порошок)\b", re.I)
WOMEN = re.compile(r"\bwom[ae]n\b|для женщин|женск\w*|\bopti-women\b")
MEN = re.compile(r"\bm[ae]ns?\b|для мужчин|мужск\w*|testosterone booster|\bopti-men\b")
NAME = {"товар", "название", "наименование"}
RETAIL = {"розница", "в розницу", "розничная цена", "ррц"}


def normalize(value):
    return " ".join(unicodedata.normalize("NFKC", str(value)).casefold().replace("ё", "е").split())


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}


def product_rows(path):
    sheet = xlrd.open_workbook(path).sheet_by_name("Прайс-лист")
    headers = [normalize(cell) for cell in sheet.row_values(0)]
    title_col = next(i for i, key in enumerate(headers) if key in NAME)
    retail_col = next(i for i, key in enumerate(headers) if key in RETAIL)
    sku_col = next((i for i, key in enumerate(headers) if key in {"артикул", "sku"}), None)
    brand = ""
    for index in range(1, sheet.nrows):
        row = sheet.row_values(index)
        title = " ".join(str(row[title_col]).split())
        if not title:
            continue
        if not any(value != "" for i, value in enumerate(row) if i != title_col):
            brand = title
            continue
        value = row[retail_col]
        if isinstance(value, str) and value.strip():
            value = float(re.sub(r"[\s₽]", "", value).replace(",", "."))
        price = value if isinstance(value, (int, float)) and value > 0 else None
        sku = str(row[sku_col]).strip() if sku_col is not None else ""
        yield index + 1, title, brand, sku, price


def import_catalog(sports, peptides):
    categories = read_json(DATA / "category-overrides.json")
    genders = read_json(DATA / "gender-overrides.json")
    photos = read_json(DATA / "photo-overrides.json")
    products, excluded, seen, slugs = [], [], set(), Counter()

    for path, is_peptide in ((sports, False), (peptides, True)):
        for row, title, brand, sku, price in product_rows(path):
            label = normalize(title)
            kind = label.removeprefix(normalize(brand)).lstrip(" -") or label
            # Product form precedes slash-separated flavour details in these workbooks.
            main = kind.split(" / ", 1)[0].split(' со вкусом ', 1)[0]
            key = ("sku", normalize(sku)) if sku else ("title", label)
            slug_base = re.sub(r"[^a-z0-9а-я]+", "-", label).strip("-")
            reason = None
            if is_peptide or REVIEW.search(kind) or re.search(r"acp-105|hell fire|eca fire|methyldrene|yellow demons", kind) or normalize(brand) in {
                "vidalista 20", "enovabio", "healing pharma", "noxygen",
                "envenom pharm", "gear", "kumdang-2",
            }:
                reason = "review-status"
            elif FOOD.search(main) or FOOD.search(label.split(" / ", 1)[0]) or normalize(brand) == "батончики" or (
                normalize(brand) in {"bombbar", "wow"} and "energy" in main
            ):
                reason = "food"
            elif ACCESSORY.search(main) or ACCESSORY.search(normalize(brand)):
                reason = "accessory"
            elif key in seen:
                reason = "duplicate"

            category, subcategory = next(
                ((group, child) for group, child, pattern in RULES if pattern.search(main) or pattern.search(label.split(" / ", 1)[0])),
                ("other", None),
            )
            override = categories.get(slug_base, {})
            category = override.get("category", category)
            subcategory = override.get("subcategory", subcategory)
            if category == "other" and not FORM.search(kind) and not reason:
                reason = "review-category"

            if reason:
                excluded.append({"file": path.name, "row": row, "title": title, "reason": reason})
                continue

            seen.add(key)
            slugs[slug_base] += 1
            slug = slug_base if slugs[slug_base] == 1 else f"{slug_base}-{slugs[slug_base]}"
            gender = "F" if WOMEN.search(main) else "M" if MEN.search(main) else "U"
            size, form = PACK.search(title), FORM.search(title)
            attributes = {"Бренд": brand}
            if size:
                attributes["Вес / объём"] = size.group()
            if form:
                attributes["Форма выпуска"] = form.group()
            if size and "/" in title:
                last = title.rsplit("/", 1)[1].strip()
                if last and not re.search(r"\d", last):
                    attributes["Вкус"] = last

            products.append({
                "slug": slug, "title": title, "price": price, "category": category,
                "subcategory": subcategory, "gender": genders.get(slug, gender),
                "images": photos.get(slug, []), "attributes": attributes,
            })

    for filename, value in (("products.json", products), ("excluded-report.json", excluded)):
        (DATA / filename).write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Товары", len(products), dict(Counter(p["category"] for p in products)))
    print("Исключения", len(excluded), dict(Counter(p["reason"] for p in excluded)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sports", type=Path)
    parser.add_argument("peptides", type=Path)
    args = parser.parse_args()
    import_catalog(args.sports, args.peptides)
