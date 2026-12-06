import json
from pathlib import Path

import uuid
from sqlalchemy import text

from app.db.database import SessionLocal
from app.db.models import Company, Profession, Country, City, Skill


BASE_DIR = Path(__file__).resolve().parent

COMPANIES_FILE = BASE_DIR / "companies.json"
PROFESSIONS_FILE = BASE_DIR / "professions.json"
COUNTRIES_FILE = BASE_DIR / "countries.json"
CITIES_FILE = BASE_DIR / "cities.json"
SKILLS_FILE = BASE_DIR / "skills.json"
TOP_SKILLS_FILE = BASE_DIR / "top_skills.json"

ALIASES_CONFIG = {
    "COMPANY": {
        "file": BASE_DIR / "companies_aliases.json",
        "table": "company_alias",
        "entity_table": "companies",
        "foreign_key": "company_id",
    },
    "PROFESSION": {
        "file": BASE_DIR / "professions_aliases.json",
        "table": "profession_alias",
        "entity_table": "professions",
        "foreign_key": "profession_id",
    },
    "COUNTRY": {
        "file": BASE_DIR / "countries_aliases.json",
        "table": "country_alias",
        "entity_table": "countries",
        "foreign_key": "country_id",
    },

    "CITY": {
        "file": BASE_DIR / "cities_aliases.json",
        "table": "city_alias",
        "entity_table": "cities",
        "foreign_key": "city_id",
    },
    "SKILL": {
        "file": BASE_DIR / "skills_aliases.json",
        "table": "skill_alias",
        "entity_table": "skills",
        "foreign_key": "skill_id",
    }
}


def load_aliases():
    aliases = {}
    ids = {}

    for entity_type, config in ALIASES_CONFIG.items():
        with open(config["file"], "r", encoding="utf-8") as file:
            items = json.load(file)["items"]

        ids_by_name = {}
        for item in items:
            if item["type"] != entity_type:
                raise ValueError(
                    f"Invalid type in {config['file']}: {item['type']}"
                )

            name = item["canonicalName"]
            if name in ids_by_name:
                raise ValueError(f"Duplicate canonical name in {config['file']}: {name!r}")
            ids_by_name[name] = uuid.UUID(item["entityId"])

        aliases[entity_type] = items
        ids[entity_type] = ids_by_name

    return aliases, ids


def seed_companies(db, ids_by_name):
    with open(COMPANIES_FILE, "r", encoding="utf-8") as file:
        companies = json.load(file)

    created = 0
    updated = 0

    for item in companies:
        company = db.query(Company).filter(Company.name == item["name"]).first()

        if company is None:
            company = Company(
                id=ids_by_name[item["name"]],
                name=item["name"],
                order=item["order"],
                area=item["area"]
            )
            db.add(company)
            created += 1
        else:
            company.order = item["order"]
            company.area = item["area"]
            updated += 1

    print(f"Companies: created={created}, updated={updated}")


def seed_professions(db, ids_by_name):
    with open(PROFESSIONS_FILE, "r", encoding="utf-8") as file:
        professions = json.load(file)

    created = 0
    updated = 0

    for item in professions:
        profession = db.query(Profession).filter(Profession.name == item["name"]).first()

        if profession is None:
            profession = Profession(
                id=ids_by_name[item["name"]],
                name=item["name"],
                order=item["order"],
                category=item["category"]
            )
            db.add(profession)
            created += 1
        else:
            profession.order = item["order"]
            profession.category = item["category"]
            updated += 1

    print(f"Professions: created={created}, updated={updated}")

def seed_countries(db, ids_by_name):
    with open(COUNTRIES_FILE, "r", encoding="utf-8") as file:
        countries = json.load(file)

    created = 0
    updated = 0

    for item in countries:
        country = (
            db.query(Country)
            .filter(Country.code == item["code"])
            .first()
        )

        if country is None:
            country = Country(
                id=ids_by_name[item["name"]],
                code=item["code"],
                name=item["name"],
                city_selection_enabled=item["city_selection_enabled"],
                sort_order=item["sort_order"],
            )
            db.add(country)
            created += 1
        else:
            country.name = item["name"]
            country.city_selection_enabled = item[
                "city_selection_enabled"
            ]
            country.sort_order = item["sort_order"]
            updated += 1

    # Города ищут страны в БД.
    db.flush()

    print(f"Countries: created={created}, updated={updated}")

def seed_cities(db, ids_by_name):
    with open(CITIES_FILE, "r", encoding="utf-8") as file:
        cities = json.load(file)

    created = 0
    updated = 0

    for item in cities:
        country = (
            db.query(Country)
            .filter(Country.code == item["country_code"])
            .first()
        )

        if country is None:
            raise ValueError(
                f"Country with code "
                f"{item['country_code']!r} was not found "
                f"for city {item['name']!r}"
            )

        city = (
            db.query(City)
            .filter(
                City.country_id == country.id,
                City.name == item["name"],
            )
            .first()
        )

        if city is None:
            city = City(
                id=ids_by_name[item["name"]],
                country=country,
                name=item["name"],
                sort_order=item["sort_order"],
            )
            db.add(city)
            created += 1
        else:
            city.sort_order = item["sort_order"]
            updated += 1

    print(f"Cities: created={created}, updated={updated}")

def seed_skills(db, ids_by_name):
    with open(SKILLS_FILE, "r", encoding="utf-8") as file:
        skills = json.load(file)

    created = 0
    skipped = 0

    for item in skills:
        skill = (
            db.query(Skill)
            .filter(Skill.name == item["name"])
            .first()
        )

        if skill is None:
            skill = Skill(
                id=ids_by_name[item["name"]],
                name=item["name"]
            )
            db.add(skill)
            created += 1
        else:
            skipped += 1

    print(f"Skills: created={created}, skipped={skipped}")

def seed_top_skills(db):
    with open(TOP_SKILLS_FILE, "r", encoding="utf-8") as file:
        items = json.load(file)

    processed = 0

    for item in items:
        profession_id = uuid.UUID(item["profession_id"])
        skill_id = uuid.UUID(item["skill_id"])

        db.execute(
            text("""
                INSERT INTO public.top_skills (
                    profession_id,
                    skill_id,
                    sort_order
                )
                VALUES (
                    :profession_id,
                    :skill_id,
                    :sort_order
                )
                ON CONFLICT (profession_id, skill_id)
                DO UPDATE SET
                    sort_order = EXCLUDED.sort_order
            """),
            {
                "profession_id": profession_id,
                "skill_id": skill_id,
                "sort_order": item["sort_order"],
            }
        )

        processed += 1

    print(f"Top skills: processed={processed}")

def seed_aliases(db, aliases, ids):
    created = 0
    skipped = 0

    for entity_type, config in ALIASES_CONFIG.items():
        table = config["table"]
        entity_table = config["entity_table"]
        foreign_key = config["foreign_key"]

        for item in aliases[entity_type]:
            entity_id = ids[entity_type][item["canonicalName"]]

            # Проверяем, что сущность существует
            entity_name = db.execute(
                text(f"""
                    SELECT name
                    FROM public.{entity_table}
                    WHERE id = :entity_id
                """),
                {"entity_id": entity_id}
            ).scalar_one_or_none()

            if entity_name is None:
                raise ValueError(
                    f"{entity_type} with id {entity_id} not found"
                )

            # Проверяем соответствие UUID и названия
            if entity_name != item["canonicalName"]:
                raise ValueError(
                    f"Name mismatch for {entity_type}: "
                    f"DB={entity_name!r}, "
                    f"JSON={item['canonicalName']!r}"
                )

            # Алиасы уже нормализованы в JSON
            for alias in item["aliases"]:
                result = db.execute(
                    text(f"""
                        INSERT INTO public.{table}
                            ({foreign_key}, alias)
                        VALUES (:entity_id, :alias)
                        ON CONFLICT DO NOTHING
                    """),
                    {
                        "entity_id": entity_id,
                        "alias": alias,
                    }
                )

                if result.rowcount > 0:
                    created += 1
                else:
                    skipped += 1

    print(f"Aliases: created={created}, skipped={skipped}")

def main():
    aliases, ids = load_aliases()
    db = SessionLocal()

    try:
        seed_companies(db, ids["COMPANY"])
        seed_professions(db, ids["PROFESSION"])
        seed_countries(db, ids["COUNTRY"])
        seed_cities(db, ids["CITY"])
        seed_skills(db, ids["SKILL"])

        db.flush()

        # Загрузка алиасов для умного поиска
        seed_aliases(db, aliases, ids)

        # Связи профессий и навыков
        seed_top_skills(db)

        db.commit()
        print("Seed completed successfully")

    except Exception as error:
        db.rollback()
        print(f"Seed failed: {error}")
        raise

    finally:
        db.close()


if __name__ == "__main__":
    main()
