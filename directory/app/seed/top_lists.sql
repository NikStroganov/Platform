BEGIN;

-- Curated onboarding defaults. Run after the base catalogs have been seeded.
LOCK TABLE public.top_companies, public.top_professions,
    public.top_countries, public.top_cities IN SHARE ROW EXCLUSIVE MODE;

CREATE TEMP TABLE top_list_seed (
    category text NOT NULL,
    lookup_key text NOT NULL,
    position integer NOT NULL CHECK (position BETWEEN 1 AND 10),
    background_color varchar(7) NOT NULL CHECK (background_color ~ '^#[0-9A-Fa-f]{6}$'),
    PRIMARY KEY (category, position),
    UNIQUE (category, lookup_key)
) ON COMMIT DROP;

INSERT INTO top_list_seed (category, lookup_key, position, background_color) VALUES
    ('company', 'Яндекс', 1, '#FFF1CC'),
    ('company', 'Сбер', 2, '#E0F5E5'),
    ('company', 'Т-Банк', 3, '#FFF4C2'),
    ('company', 'Авито', 4, '#DFF5FC'),
    ('company', 'Ozon', 5, '#E0EAFF'),
    ('company', 'VK', 6, '#E1EFFF'),
    ('company', 'Альфа-Банк', 7, '#FFE5E2'),
    ('company', 'Wildberries', 8, '#F7E4F5'),
    ('company', 'Лаборатория Касперского', 9, '#DDF4EF'),
    ('company', '2ГИС', 10, '#EAF5D8'),
    ('profession', 'Backend-разработчик', 1, '#E0EDFF'),
    ('profession', 'Fullstack-разработчик', 2, '#E3E9FA'),
    ('profession', 'QA Engineer', 3, '#E1F4E7'),
    ('profession', 'Системный аналитик', 4, '#E1F2F5'),
    ('profession', 'Data Analyst', 5, '#EDE6F8'),
    ('profession', 'DevOps-инженер', 6, '#FCECDD'),
    ('profession', 'UX/UI-дизайнер', 7, '#F9E4EF'),
    ('profession', 'Бизнес-аналитик', 8, '#E7F3E0'),
    ('profession', 'Data Engineer', 9, '#DFF3EF'),
    ('profession', 'Технический менеджер продукта', 10, '#FFF0D2'),
    ('country', 'RU', 1, '#E5EDFF'),
    ('country', 'KZ', 2, '#DDF5F7'),
    ('country', 'BY', 3, '#E9F4E5'),
    ('country', 'AM', 4, '#FEEAD8'),
    ('country', 'GE', 5, '#FBE5E5'),
    ('country', 'RS', 6, '#EAE9FA'),
    ('country', 'UZ', 7, '#DFF3ED'),
    ('country', 'TR', 8, '#FCE7E4'),
    ('country', 'AE', 9, '#F4EDD9'),
    ('country', 'DE', 10, '#FAEED7'),
    ('city', 'Москва', 1, '#FCE5E7'),
    ('city', 'Санкт-Петербург', 2, '#E2ECFB'),
    ('city', 'Казань', 3, '#E0F3EA'),
    ('city', 'Екатеринбург', 4, '#ECE7F8'),
    ('city', 'Новосибирск', 5, '#E2F2F7'),
    ('city', 'Нижний Новгород', 6, '#F9EBD8'),
    ('city', 'Краснодар', 7, '#FFF0C9'),
    ('city', 'Самара', 8, '#E1F1F0'),
    ('city', 'Ростов-на-Дону', 9, '#FBE8DF'),
    ('city', 'Красноярск', 10, '#E5F0E2');

CREATE TEMP TABLE resolved_top_list_seed ON COMMIT DROP AS
SELECT seed.*,
       COALESCE(company.id, profession.id, country.id, city.id) AS entity_id,
       existing_company.logo_key
FROM top_list_seed seed
LEFT JOIN public.companies company
    ON seed.category = 'company' AND company.name = seed.lookup_key
LEFT JOIN public.professions profession
    ON seed.category = 'profession' AND profession.name = seed.lookup_key
LEFT JOIN public.countries country
    ON seed.category = 'country' AND country.code = seed.lookup_key
LEFT JOIN public.countries city_country
    ON seed.category = 'city' AND city_country.code = 'RU'
LEFT JOIN public.cities city
    ON city.country_id = city_country.id AND city.name = seed.lookup_key
LEFT JOIN public.top_companies existing_company
    ON existing_company.company_id = company.id;

DO $$
DECLARE
    invalid_keys text;
BEGIN
    SELECT string_agg(category || ': ' || lookup_key, ', ' ORDER BY category, position)
    INTO invalid_keys
    FROM (
        SELECT category, lookup_key, position
        FROM resolved_top_list_seed
        GROUP BY category, lookup_key, position
        HAVING count(*) <> 1 OR count(entity_id) <> 1
    ) invalid;

    IF invalid_keys IS NOT NULL THEN
        RAISE EXCEPTION 'Missing or ambiguous catalog entries: %', invalid_keys;
    END IF;
END
$$;

-- Replace the rankings atomically, preserving any stored logos for retained companies.
DELETE FROM public.top_companies;
DELETE FROM public.top_professions;
DELETE FROM public.top_countries;
DELETE FROM public.top_cities;

INSERT INTO public.top_companies (company_id, position, background_color, logo_key)
SELECT entity_id, position, background_color, logo_key
FROM resolved_top_list_seed WHERE category = 'company';

INSERT INTO public.top_professions (profession_id, position, background_color)
SELECT entity_id, position, background_color
FROM resolved_top_list_seed WHERE category = 'profession';

INSERT INTO public.top_countries (country_id, position, background_color)
SELECT entity_id, position, background_color
FROM resolved_top_list_seed WHERE category = 'country';

INSERT INTO public.top_cities (city_id, position, background_color)
SELECT entity_id, position, background_color
FROM resolved_top_list_seed WHERE category = 'city';

COMMIT;
