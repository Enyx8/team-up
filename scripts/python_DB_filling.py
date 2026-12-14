import httpx
from faker import Faker
from sqlalchemy import select
from typing import Annotated
from sqlalchemy.orm import Session
from fastapi import Depends
import sys
from pathlib import Path

# to keep the file in "database" folder
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))
import models
from database import SessionLocal

BASE = "http://127.0.0.1:8000"

Faker.seed(111)
fake = Faker("ru_RU")


def make_user():
    return {
        "email": fake.unique.email(),
        "password": "12345678",
        "full_name": fake.name(),
        "university_id": fake.random_int(1, 10),
        "course": fake.random_int(1, 4),
        "telegram": "@" + fake.user_name(),
        "avatar_color": fake.hex_color(),
    }


def make_listing(full_name: str, university: str):
    with SessionLocal() as db:
        result = db.execute(select(models.Skills.name))
        skills = result.scalars().all()
    return {
        "type": fake.random_element(["seeking_team", "seeking_members"]),
        "role_focus": fake.random_element(
            [
                "backend",
                "frontend",
                "fullstack",
                "mobile",
                "ml",
                "data",
                "devops",
                "qa",
                "design",
                "pm",
            ]
        ),
        "bio": fake.text(max_nb_chars=100),
        "format": fake.random_element(["online", "offline"]),
        "github_url": f"https://github.com/{fake.user_name()}",
        "skills": fake.random_elements(elements=skills, length=3, unique=True),
        "slots_needed": fake.random_int(1, 4),
        "full_name": full_name,
        "university": university,
    }


with httpx.Client(base_url=BASE) as client:
    for _ in range(50):  # 50 users
        user = make_user()
        r = client.post("/users", json=user)
        if r.status_code != 201:
            print("register failed:", r.status_code, r.text)
            continue

        r = client.post(
            "/users/token",
            data={"username": user["email"], "password": user["password"]},
        )
        headers = {"Authorization": f"Bearer {r.json()['access_token']}"}

        with SessionLocal() as db:
            university = db.scalar(
                select(models.Universities.name).where(
                    models.Universities.id == user["university_id"]
                )
            )
            for _ in range(fake.random_int(0, 3)):
                client.post(
                    "/listings",
                    json=make_listing(user["full_name"], university),
                    headers=headers,
                )
