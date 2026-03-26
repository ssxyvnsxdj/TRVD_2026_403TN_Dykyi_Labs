from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.group_membership import GroupMembership


class GroupMembershipRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_membership(self, group_id: int, user_id: int) -> GroupMembership | None:
        stmt = select(GroupMembership).where(
            GroupMembership.group_id == group_id,
            GroupMembership.user_id == user_id,
        )
        return self.db.scalar(stmt)

    def list_by_user(self, user_id: int) -> list[GroupMembership]:
        stmt = select(GroupMembership).where(GroupMembership.user_id == user_id)
        return list(self.db.scalars(stmt).all())

    def list_by_group(self, group_id: int) -> list[GroupMembership]:
        stmt = select(GroupMembership).where(GroupMembership.group_id == group_id)
        return list(self.db.scalars(stmt).all())

    def add_member(self, group_id: int, user_id: int, membership_role: str) -> GroupMembership:
        membership = GroupMembership(
            group_id=group_id,
            user_id=user_id,
            membership_role=membership_role,
        )
        self.db.add(membership)
        self.db.commit()
        self.db.refresh(membership)
        return membership
