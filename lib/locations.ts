/** Georgian regions and their main cities. Used by filters, seller profiles, listings. */
export type Region = {
  slug: string;
  names: { ka: string; en: string; ru: string };
  cities: { slug: string; names: { ka: string; en: string; ru: string } }[];
};

export const REGIONS: Region[] = [
  {
    slug: "tbilisi",
    names: { ka: "თბილისი", en: "Tbilisi", ru: "Тбилиси" },
    cities: [
      { slug: "tbilisi", names: { ka: "თბილისი", en: "Tbilisi", ru: "Тбилиси" } },
      { slug: "vake", names: { ka: "ვაკე", en: "Vake", ru: "Ваке" } },
      { slug: "saburtalo", names: { ka: "საბურთალო", en: "Saburtalo", ru: "Сабуртало" } },
      { slug: "gldani", names: { ka: "გლდანი", en: "Gldani", ru: "Глдани" } },
      { slug: "isani", names: { ka: "ისანი", en: "Isani", ru: "Исани" } },
      { slug: "didube", names: { ka: "დიდუბე", en: "Didube", ru: "Дидубе" } },
    ],
  },
  {
    slug: "adjara",
    names: { ka: "აჭარა", en: "Adjara", ru: "Аджария" },
    cities: [
      { slug: "batumi", names: { ka: "ბათუმი", en: "Batumi", ru: "Батуми" } },
      { slug: "kobuleti", names: { ka: "ქობულეთი", en: "Kobuleti", ru: "Кобулети" } },
      { slug: "chakvi", names: { ka: "ჩაქვი", en: "Chakvi", ru: "Чакви" } },
    ],
  },
  {
    slug: "imereti",
    names: { ka: "იმერეთი", en: "Imereti", ru: "Имерети" },
    cities: [
      { slug: "kutaisi", names: { ka: "ქუთაისი", en: "Kutaisi", ru: "Кутаиси" } },
      { slug: "samtredia", names: { ka: "სამტრედია", en: "Samtredia", ru: "Самтредиа" } },
      { slug: "zestafoni", names: { ka: "ზესტაფონი", en: "Zestafoni", ru: "Зестафони" } },
    ],
  },
  {
    slug: "kvemo-kartli",
    names: { ka: "ქვემო ქართლი", en: "Kvemo Kartli", ru: "Квемо-Картли" },
    cities: [
      { slug: "rustavi", names: { ka: "რუსთავი", en: "Rustavi", ru: "Рустави" } },
      { slug: "marneuli", names: { ka: "მარნეული", en: "Marneuli", ru: "Марнеули" } },
    ],
  },
  {
    slug: "kakheti",
    names: { ka: "კახეთი", en: "Kakheti", ru: "Кахети" },
    cities: [
      { slug: "telavi", names: { ka: "თელავი", en: "Telavi", ru: "Телави" } },
      { slug: "signagi", names: { ka: "სიღნაღი", en: "Signagi", ru: "Сигнахи" } },
      { slug: "gurjaani", names: { ka: "გურჯაანი", en: "Gurjaani", ru: "Гурджаани" } },
    ],
  },
  {
    slug: "samtskhe-javakheti",
    names: { ka: "სამცხე-ჯავახეთი", en: "Samtskhe-Javakheti", ru: "Самцхе-Джавахети" },
    cities: [
      { slug: "akhaltsikhe", names: { ka: "ახალციხე", en: "Akhaltsikhe", ru: "Ахалцихе" } },
      { slug: "borjomi", names: { ka: "ბორჯომი", en: "Borjomi", ru: "Боржоми" } },
    ],
  },
  {
    slug: "samegrelo",
    names: { ka: "სამეგრელო", en: "Samegrelo", ru: "Самегрело" },
    cities: [
      { slug: "zugdidi", names: { ka: "ზუგდიდი", en: "Zugdidi", ru: "Зугдиди" } },
      { slug: "poti", names: { ka: "ფოთი", en: "Poti", ru: "Поти" } },
    ],
  },
  {
    slug: "guria",
    names: { ka: "გურია", en: "Guria", ru: "Гурия" },
    cities: [{ slug: "ozurgeti", names: { ka: "ოზურგეთი", en: "Ozurgeti", ru: "Озургети" } }],
  },
  {
    slug: "mtskheta-mtianeti",
    names: { ka: "მცხეთა-მთიანეთი", en: "Mtskheta-Mtianeti", ru: "Мцхета-Мтианети" },
    cities: [
      { slug: "mtskheta", names: { ka: "მცხეთა", en: "Mtskheta", ru: "Мцхета" } },
      { slug: "gudauri", names: { ka: "გუდაური", en: "Gudauri", ru: "Гудаури" } },
      { slug: "stepantsminda", names: { ka: "სტეფანწმინდა", en: "Stepantsminda", ru: "Степанцминда" } },
    ],
  },
  {
    slug: "racha-lechkhumi",
    names: { ka: "რაჭა-ლეჩხუმი", en: "Racha-Lechkhumi", ru: "Рача-Лечхуми" },
    cities: [{ slug: "ambrolauri", names: { ka: "ამბროლაური", en: "Ambrolauri", ru: "Амбролаури" } }],
  },
  {
    slug: "shida-kartli",
    names: { ka: "შიდა ქართლი", en: "Shida Kartli", ru: "Шида-Картли" },
    cities: [{ slug: "gori", names: { ka: "გორი", en: "Gori", ru: "Гори" } }],
  },
  {
    slug: "abkhazia",
    names: { ka: "აფხაზეთი", en: "Abkhazia", ru: "Абхазия" },
    cities: [{ slug: "sukhumi", names: { ka: "სოხუმი", en: "Sukhumi", ru: "Сухуми" } }],
  },
];

export function regionName(slug: string | null | undefined, locale: string) {
  if (!slug) return "";
  const region = REGIONS.find((r) => r.slug === slug);
  if (!region) return slug;
  return region.names[locale as "ka" | "en" | "ru"] ?? region.names.en;
}

export function cityName(slug: string | null | undefined, locale: string) {
  if (!slug) return "";
  for (const region of REGIONS) {
    const city = region.cities.find((c) => c.slug === slug);
    if (city) return city.names[locale as "ka" | "en" | "ru"] ?? city.names.en;
  }
  return slug;
}

export function locationLabel(
  region: string | null | undefined,
  city: string | null | undefined,
  locale: string,
) {
  const parts = [cityName(city, locale), regionName(region, locale)].filter(Boolean);
  return parts.join(", ");
}
