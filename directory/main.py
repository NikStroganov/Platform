from sqlalchemy import text

from app.db.database import Base, engine
import app.db.models


def main():
    with engine.begin() as connection:
        connection.execute(text("CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public"))
        Base.metadata.create_all(bind=connection)
    print("Tables created successfully")


if __name__ == "__main__":
    main()
