import uuid
from typing import Annotated

import models
from database import get_db
from fastapi import HTTPException, Depends, status, APIRouter
from schemas import (
    DashboardStats,
)
from sqlalchemy import select, func
from sqlalchemy.orm import Session
from auth import require_admin

router = APIRouter(dependencies=[Depends(require_admin)])


def is_admin(db: Session, user_id: uuid.UUID) -> bool:
    return db.get(models.Admin, user_id) is not None


"""
------------------
------GETTING-----
------------------
"""


@router.get("/category", response_model=list[DashboardStats])
def get_stats_by_category(db: Annotated[Session, Depends(get_db)]):
    stmt = (
        select(
            models.Skills.category,
            func.count(models.UserSkills.user_id).label("users_count"),
        )
        .join(models.UserSkills, models.UserSkills.skill_id == models.Skills.id)
        .group_by(models.Skills.category)
        .order_by(func.count(models.UserSkills.user_id).desc())
    )
    rows = db.execute(stmt).all()
    JSON_response = [{"name": r.category, "users_count": r.users_count} for r in rows]
    return JSON_response


@router.get("/{category}", response_model=list[DashboardStats])
def get_stats_in_category(category: str, db: Annotated[Session, Depends(get_db)]):
    """Returned rows will be looking like this:
    [('Pytohn', 42), ('Go', 4)] (before the conversion to JSON)
    JSON will have format of [{"name": "Python:, "users_count: 1}, {"name": "Go", "users_count: 2}]
    Category isnt case-sensitive in this schema
    """

    does_category_exist = db.scalar(
        select(
            select(models.Skills)
            .where(func.lower(models.Skills.category) == category.lower())
            .exists()
        )
    )
    if not does_category_exist:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="This category doesnt exist"
        )

    stmt = (
        select(
            models.Skills.name,
            func.count(models.UserSkills.user_id).label("users_count"),
        )
        .join(models.UserSkills, models.UserSkills.skill_id == models.Skills.id)
        .where(func.lower(models.Skills.category) == category.lower())
        .group_by(models.Skills.name)
        .order_by(func.count(models.UserSkills.user_id).desc())
    )
    rows = db.execute(stmt).all()
    JSON_response = [{"name": r.name, "users_count": r.users_count} for r in rows]
    return JSON_response
