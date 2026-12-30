export type Audience = "M" | "F";
export type GoalId = "weight-loss" | "muscle-gain" | "mass-gain" | "energy";
export type SlotId = "base" | "casein" | "creatine" | "preworkout" | "whey" | "vitamins" | "magnesium" | "b12" | "iron";
/** Товар с `optional` показан рядом с комплексом, но в сумму не входит. */
export type Slot = { id: SlotId; label: string; note?: string; optional?: boolean };
export type Recommendation = { id: GoalId; title: string; category: string; intro: string; points: string[]; slots: Slot[] };
export type BundleMap = Record<Audience, Record<GoalId, Partial<Record<SlotId, string>>>>;

export const audiences: { id: Audience; label: string }[] = [
  { id: "M", label: "Для него" },
  { id: "F", label: "Для неё" },
];

const trainingGoals: Recommendation[] = [
  {
    id: "weight-loss",
    title: "Я хочу похудеть",
    category: "protein",
    intro: "Вес уходит, когда энергии тратится больше, чем поступает. Добавки этого не заменяют, но помогают добирать белок и сохранять мышцы.",
    points: [
      "Умеренный дефицит калорий и силовые тренировки — основа.",
      "Белок: ориентир 1,4–2,0 г на кг веса в день, порциями по 20–40 г.",
      "Креатин моногидрат: 3–5 г в день для силы на тренировках.",
    ],
    slots: [
      { id: "base", label: "Основа" },
      { id: "casein", label: "На вечер" },
      { id: "creatine", label: "Для тренировок" },
    ],
  },
  {
    id: "muscle-gain",
    title: "Я хочу набрать мышечную массу",
    category: "protein",
    intro: "Мышцы растут от силовых тренировок, белка и достаточного количества энергии. Этот набор закрывает базу.",
    points: [
      "Белок: 1,4–2,0 г на кг веса в день; выше ~1,6 г/кг дополнительный прирост мышц обычно не даёт.",
      "Креатин моногидрат: 3–5 г в день, ежедневно.",
      "Небольшой профицит калорий, около 10–20% над поддержанием.",
    ],
    slots: [
      { id: "base", label: "Основа" },
      { id: "creatine", label: "Для силы" },
      { id: "preworkout", label: "Перед тренировкой" },
      { id: "casein", label: "Перед сном" },
    ],
  },
  {
    id: "mass-gain",
    title: "Я хочу набрать общую массу",
    category: "gainers",
    intro: "Чтобы набрать вес, нужно есть больше, чем тратишь. Гейнер помогает добрать калории, когда обычной еды не хватает.",
    points: [
      "Профицит около 10–20% над поддержанием; ориентир — прибавка 0,25–0,5% веса тела в неделю.",
      "Чем агрессивнее профицит, тем больше лишнего жира в наборе.",
      "Силовые тренировки направят набор в мышцы; белок держи на уровне 1,4–2,0 г на кг веса.",
    ],
    slots: [
      { id: "base", label: "Основа" },
      { id: "creatine", label: "Для силы" },
      { id: "whey", label: "Добор белка" },
    ],
  },
];

const sleep = "Сон: большинству взрослых нужно 7–9 часов.";
const doctor = "Вялость держится несколько недель или мешает жить — сходи к врачу: причина может быть медицинской.";

const personal: Record<Audience, { points: string[]; vitamins: string; energy: Recommendation }> = {
  M: {
    vitamins: "Мужские витамины",
    points: [
      "Пример: при весе 80 кг это 112–160 г белка в день.",
      "Витамины взяли мужские: железа мужчинам нужно 8,7 мг в день, а женщинам 19–49 лет — 14,8 мг.",
    ],
    energy: {
      id: "energy",
      title: "Я устал от вялости",
      category: "vitamins",
      intro: "Начни со сна, еды и движения: без них добавки не помогут. Набор закрывает витамины, магний и силу на тренировках.",
      points: [
        sleep,
        "Магний и витамин B12 способствуют снижению усталости. Мужчинам нужно около 300 мг магния в день, из добавок — не больше 400 мг.",
        "Креатин моногидрат: 3–5 г в день, если тренируешься.",
        "Железо без анализа не пей: мужчинам нужно 8,7 мг в день, обычно хватает еды.",
        doctor,
      ],
      slots: [
        { id: "base", label: "Мужские витамины" },
        { id: "magnesium", label: "Магний" },
        { id: "b12", label: "Витамин B12" },
        { id: "creatine", label: "Для тренировок" },
      ],
    },
  },
  F: {
    vitamins: "Женские витамины",
    points: [
      "Пример: при весе 60 кг это 84–120 г белка в день.",
      "Витамины взяли женские: железа женщинам 19–49 лет нужно 14,8 мг в день, а мужчинам — 8,7 мг.",
    ],
    energy: {
      id: "energy",
      title: "Я устала от вялости",
      category: "vitamins",
      intro: "Начни со сна, еды и движения: без них добавки не помогут. Набор закрывает витамины и магний, а железо сначала проверь анализом.",
      points: [
        sleep,
        "Магний и витамин B12 способствуют снижению усталости. Женщинам нужно около 270 мг магния в день, из добавок — не больше 400 мг.",
        "Нехватка железа вызывает усталость, а при обильных месячных её риск выше. Норма для женщин 19–49 лет — 14,8 мг в день.",
        "Отдельную добавку с железом пей, только если анализ показал нехватку и дозу назначил врач: избыток вреден.",
        doctor,
      ],
      slots: [
        { id: "base", label: "Женские витамины" },
        { id: "magnesium", label: "Магний" },
        { id: "b12", label: "Витамин B12" },
        { id: "iron", label: "Железо", note: "Только по анализу, не в сумме", optional: true },
      ],
    },
  },
};

const goalsFor = (audience: Audience): Recommendation[] => {
  const { points, vitamins, energy } = personal[audience];
  return [
    ...trainingGoals.map((goal) => ({ ...goal, points: [...goal.points, ...points], slots: [...goal.slots, { id: "vitamins" as const, label: vitamins }] })),
    energy,
  ];
};

export const recommendations: Record<Audience, Recommendation[]> = { M: goalsFor("M"), F: goalsFor("F") };

export const disclaimer = "Информация носит справочный характер и не заменяет консультацию врача или диетолога. При заболеваниях почек и других хронических состояниях, беременности и приёме лекарств проконсультируйтесь со специалистом. Добавки не являются лекарственными средствами.";

export const sources = [
  ["ISSN: протеин и тренировки, 2017", "https://pubmed.ncbi.nlm.nih.gov/28642676/"],
  ["ISSN: креатин, 2017", "https://pubmed.ncbi.nlm.nih.gov/28615996/"],
  ["ISSN: диеты и состав тела, 2017", "https://pubmed.ncbi.nlm.nih.gov/28630601/"],
  ["IOC: добавки для спортсменов, 2018", "https://pubmed.ncbi.nlm.nih.gov/29540367/"],
  ["Morton et al.: мета-анализ протеиновых добавок, 2018", "https://pubmed.ncbi.nlm.nih.gov/28698222/"],
  ["Обзор питания в период набора массы, 2019", "https://pubmed.ncbi.nlm.nih.gov/31247944/"],
  ["NHS: усталость и когда идти к врачу", "https://www.nhs.uk/symptoms/tiredness-and-fatigue/"],
  ["NHS: сколько нужно спать", "https://www.nhs.uk/every-mind-matters/mental-health-issues/sleep/"],
  ["NHS: железо", "https://www.nhs.uk/conditions/vitamins-and-minerals/iron/"],
  ["NHS: анемия из-за нехватки железа", "https://www.nhs.uk/conditions/iron-deficiency-anaemia/"],
  ["NHS: магний", "https://www.nhs.uk/conditions/vitamins-and-minerals/others/"],
  ["Регламент ЕС 432/2012: магний, B12 и усталость", "https://www.legislation.gov.uk/eur/2012/432/annex"],
] as const;
