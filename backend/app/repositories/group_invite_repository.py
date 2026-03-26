from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.group_invite import GroupInvite


class GroupInviteRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, group_id: int, email: str, token: str, created_by_id: int) -> GroupInvite:
        invite = GroupInvite(
            group_id=group_id,
            email=email,
            token=token,
            created_by_id=created_by_id,
        )
        self.db.add(invite)
        self.db.commit()
        self.db.refresh(invite)
        return invite

    def get_by_token(self, token: str) -> GroupInvite | None:
        stmt = select(GroupInvite).where(GroupInvite.token == token)
        return self.db.scalar(stmt)

    def get_by_id(self, invite_id: int) -> GroupInvite | None:
        return self.db.get(GroupInvite, invite_id)

    def list_by_group(self, group_id: int) -> list[GroupInvite]:
        stmt = select(GroupInvite).where(GroupInvite.group_id == group_id).order_by(GroupInvite.created_at.desc())
        return list(self.db.scalars(stmt).all())

    def list_pending_for_email(self, email: str) -> list[GroupInvite]:
        stmt = (
            select(GroupInvite)
            .where(GroupInvite.email == email.lower(), GroupInvite.accepted_at.is_(None))
            .order_by(GroupInvite.created_at.desc())
        )
        return list(self.db.scalars(stmt).all())

    def mark_accepted(self, invite: GroupInvite) -> GroupInvite:
        invite.accepted_at = datetime.now(UTC)
        self.db.add(invite)
        self.db.commit()
        self.db.refresh(invite)
        return invite

    def delete(self, invite: GroupInvite) -> None:
        self.db.delete(invite)
        self.db.commit()
