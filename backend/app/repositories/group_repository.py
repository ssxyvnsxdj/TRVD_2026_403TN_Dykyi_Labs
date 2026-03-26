from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.group import Group


class GroupRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, group_id: int) -> Group | None:
        return self.db.get(Group, group_id)

    def get_by_invite_code(self, invite_code: str) -> Group | None:
        stmt = select(Group).where(Group.invite_code == invite_code)
        return self.db.scalar(stmt)

    def is_invite_code_taken(self, invite_code: str) -> bool:
        stmt = select(Group.id).where(Group.invite_code == invite_code)
        return self.db.scalar(stmt) is not None

    def create(self, name: str, description: str, invite_code: str, created_by_id: int) -> Group:
        group = Group(
            name=name,
            description=description,
            invite_code=invite_code,
            created_by_id=created_by_id,
        )
        self.db.add(group)
        self.db.commit()
        self.db.refresh(group)
        return group
