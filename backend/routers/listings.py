import uuid
from typing import Annotated

import models as models
from database import Base, engine, get_db
from fastapi import HTTPException, Depends, status, APIRouter
from listing_catalog import enrich_listings, enrich_one
from schemas import (
    ListingCatalogResponse,
    ListingCreate,
    ListingResponse,
    ListingUpdatePartial,
    ListingUpdateFull,
)
from sqlalchemy import delete, select, func
from sqlalchemy.orm import Session
from auth import CurrentUser

router = APIRouter()


def is_admin(db: Session, user_id: uuid.UUID) -> bool:
    return db.get(models.Admin, user_id) is not None


def _resolve_skills(
    db: Session, names: list[str]
) -> tuple[list[str], dict[str, models.Skills]]:
    """Проверяет, что все навыки есть в справочнике. Возвращает имена и строки skills."""
    skill_names = [name.strip() for name in names if name.strip()]
    if not skill_names:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Нужен хотя бы один навык",
        )

    skill_rows = (
        db.execute(select(models.Skills).where(models.Skills.name.in_(skill_names)))
        .scalars()
        .all()
    )
    skills_by_name = {row.name: row for row in skill_rows}
    missing = [name for name in skill_names if name not in skills_by_name]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Неизвестный навык: {', '.join(missing)}",
        )
    return skill_names, skills_by_name


def _delete_user_skills_tied_to_listing(db: Session, listing_id: uuid.UUID) -> None:
    # also delete the skills for user
    author_id = db.scalar(
        select(models.Listing.author_id).where(models.Listing.id == listing_id)
    )
    stmt = (
        select(models.UserSkills)
        .join(
            models.ListingSkills,
            models.ListingSkills.skill_id == models.UserSkills.skill_id,
        )
        .where(
            models.ListingSkills.listing_id == listing_id,
            models.UserSkills.user_id == author_id,
        )
    )

    rows = db.execute(stmt).scalars().all()
    for row in rows:
        db.delete(row)


def _replace_listing_skills(
    db: Session,
    listing_id: uuid.UUID,
    skill_names: list[str],
    skills_by_name: dict[str, models.Skills],
) -> None:
    # also delete the skills for user
    _delete_user_skills_tied_to_listing(db, listing_id)

    db.execute(
        delete(models.ListingSkills).where(
            models.ListingSkills.listing_id == listing_id
        )
    )

    author_id = db.scalar(
        select(models.Listing.author_id).where(models.Listing.id == listing_id)
    )

    for name in skill_names:
        skill_id = skills_by_name[name].id
        db.add(models.ListingSkills(listing_id=listing_id, skill_id=skill_id))
        existing = set(
            db.scalars(
                select(models.UserSkills.skill_id).where(
                    models.UserSkills.user_id == author_id
                )
            )
        )
        if skill_id not in existing:
            db.add(models.UserSkills(user_id=author_id, skill_id=skill_id))


def _replace_listing_role(
    db: Session, listing: models.Listing, slots_needed: int | None
) -> None:
    db.execute(
        delete(models.ListingRoles).where(models.ListingRoles.listing_id == listing.id)
    )
    if listing.type == "seeking_members":
        db.add(
            models.ListingRoles(
                listing_id=listing.id,
                role_focus=listing.role_focus,
                slots_needed=slots_needed or 1,
            )
        )


def _apply_author_profile(
    db: Session,
    user: models.User,
    full_name: str,
    university: str | None,
    github: str | None,
    listing_type: str,
    *,
    clear_empty: bool = False,
) -> None:
    """Имя и вуз живут в users, GitHub студента — тоже в users.

    clear_empty=True используется при правке: пустое значение очищает поле.
    """
    user.full_name = full_name.strip()

    if listing_type == "seeking_team" and (github or clear_empty):
        user.github_url = github

    if university:
        university_row = (
            db.execute(
                select(models.Universities).where(
                    models.Universities.name == university
                )
            )
            .scalars()
            .first()
        )
        if university_row:
            user.university_id = university_row.id
    elif clear_empty:
        user.university_id = None


"""
------------------
------GETTING-----
------------------
"""


@router.get("/{listing_id}", response_model=ListingCatalogResponse)
def get_one_listing(listing_id: uuid.UUID, db: Annotated[Session, Depends(get_db)]):
    result = db.execute(select(models.Listing).where(models.Listing.id == listing_id))
    listing = result.scalars().first()
    if not listing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found"
        )
    catalog_item = enrich_one(db, listing)
    if not catalog_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Listing author not found"
        )
    return catalog_item


@router.get("", response_model=list[ListingCatalogResponse])
def get_listings(db: Annotated[Session, Depends(get_db)]):
    result = db.execute(
        select(models.Listing)
        .where(models.Listing.status == "active")
        .order_by(models.Listing.created_at.desc())
    )
    listings = result.scalars().all()
    return enrich_listings(db, listings)


"""
----------------------------------------
------------POSTING---------------------
----------------------------------------
"""


@router.post(
    "",
    response_model=ListingCatalogResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_listing(
    listing: ListingCreate,
    current_user: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    skill_names, skills_by_name = _resolve_skills(db, listing.skills)

    if listing.type == "seeking_members" and not listing.role_focus:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Для запроса команды укажи роль",
        )

    github = listing.github_url.strip() if listing.github_url else None
    listing_github = github if listing.type == "seeking_members" else None

    new_listing = models.Listing(
        author_id=current_user.id,
        type=listing.type,
        role_focus=listing.role_focus,
        bio=listing.bio,
        format=listing.format,
        status="active",
        hackathons_count=0,
        github_url=listing_github,
    )
    db.add(new_listing)
    db.flush()

    _replace_listing_skills(db, new_listing.id, skill_names, skills_by_name)
    _replace_listing_role(db, new_listing, listing.slots_needed)
    _apply_author_profile(
        db, current_user, listing.full_name, listing.university, github, listing.type
    )

    db.commit()
    db.refresh(new_listing)
    catalog_item = enrich_one(db, new_listing)
    if not catalog_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Listing author not found"
        )
    return catalog_item


"""
--------------------------
----------UPDATING--------
--------------------------
"""


@router.put("/{listing_id}", response_model=ListingCatalogResponse)
def update_listing_full(
    listing_data: ListingUpdateFull,
    listing_id: uuid.UUID,
    current_user: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    result = db.execute(select(models.Listing).where(models.Listing.id == listing_id))
    listing = result.scalars().first()
    if not listing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found"
        )

    if listing.author_id != current_user.id and not is_admin(db, current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to edit this post",
        )

    skill_names, skills_by_name = _resolve_skills(db, listing_data.skills)

    if listing_data.type == "seeking_members" and not listing_data.role_focus:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Для запроса команды укажи роль",
        )

    github = listing_data.github_url.strip() if listing_data.github_url else None

    skill_names, skills_by_name = _resolve_skills(db, listing_data.skills)

    if listing_data.type == "seeking_members" and not listing_data.role_focus:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Для запроса команды укажи роль",
        )

    github = listing_data.github_url.strip() if listing_data.github_url else None

    listing.type = listing_data.type
    listing.role_focus = listing_data.role_focus
    listing.bio = listing_data.bio
    listing.format = listing_data.format
    listing.github_url = github if listing_data.type == "seeking_members" else None

    _replace_listing_skills(db, listing.id, skill_names, skills_by_name)
    _replace_listing_role(db, listing, listing_data.slots_needed)
    _apply_author_profile(
        db,
        current_user,
        listing_data.full_name,
        listing_data.university,
        github,
        listing_data.type,
        clear_empty=True,
    )

    db.commit()
    db.refresh(listing)
    catalog_item = enrich_one(db, listing)
    if not catalog_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Listing author not found"
        )
    return catalog_item


@router.patch("/{listing_id}", response_model=ListingResponse)
def update_listing_partial(
    listing_data: ListingUpdatePartial,
    listing_id: uuid.UUID,
    current_user: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    result = db.execute(select(models.Listing).where(models.Listing.id == listing_id))
    listing = result.scalars().first()
    if not listing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found"
        )

    if listing.author_id != current_user.id and not is_admin(db, current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to edit this post",
        )

    update_data = listing_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(listing, field, value)

    db.commit()
    db.refresh(listing)
    return listing


"""
--------------------------
----------DELETING--------
--------------------------
"""


@router.delete("/{listing_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_listing(
    listing_id: uuid.UUID,
    current_user: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    result = db.execute(select(models.Listing).where(models.Listing.id == listing_id))
    listing = result.scalars().first()
    if not listing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found"
        )

    if listing.author_id != current_user.id and not is_admin(db, current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete this post",
        )

    # also delete the skills in user_skills
    _delete_user_skills_tied_to_listing(db, listing_id)

    db.delete(listing)
    db.commit()
