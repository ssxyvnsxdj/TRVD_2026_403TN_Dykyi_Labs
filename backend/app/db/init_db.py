from sqlalchemy import inspect, select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.base import Base
from app.db.session import engine
from app.models.role import Role
from app.models.user import User


def initialize_database() -> None:
    if _requires_schema_reset():
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    with Session(bind=engine) as session:
        seed_default_roles(session)
        seed_default_admin(session)


def seed_default_roles(db: Session) -> None:
    for role_name in ("admin", "user"):
        exists = db.scalar(select(Role).where(Role.name == role_name))
        if exists is None:
            db.add(Role(name=role_name))
    db.commit()


def seed_default_admin(db: Session) -> None:
    admin_email = "admin@example.com"
    existing_admin = db.scalar(select(User).where(User.email == admin_email))
    if existing_admin is not None:
        return

    admin_role = db.scalar(select(Role).where(Role.name == "admin"))
    if admin_role is None:
        return

    admin_user = User(
        email=admin_email,
        full_name="System Admin",
        password_hash=hash_password("Admin12345"),
        role_id=admin_role.id,
    )
    db.add(admin_user)
    db.commit()


def _requires_schema_reset() -> bool:
    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    if "tasks" not in tables:
        return False

    task_columns = {column["name"] for column in inspector.get_columns("tasks")}
    required_task_columns = {
        "group_id",
        "creator_id",
        "assignee_id",
        "task_type",
        "estimated_hours",
        "labels",
        "start_date",
    }
    if not required_task_columns.issubset(task_columns):
        return True

    required_tables = {"groups", "group_memberships", "group_invites"}
    return not required_tables.issubset(tables)
