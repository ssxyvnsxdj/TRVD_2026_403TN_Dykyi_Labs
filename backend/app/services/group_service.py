import secrets
import string
from uuid import uuid4

from app.models.group import Group
from app.models.group_membership import GroupMembership
from app.models.user import User
from app.repositories.group_invite_repository import GroupInviteRepository
from app.repositories.group_membership_repository import GroupMembershipRepository
from app.repositories.group_repository import GroupRepository
from app.repositories.user_repository import UserRepository
from app.schemas.group import (
    GroupCreateRequest,
    GroupInviteCreateRequest,
    GroupInviteRead,
    IncomingGroupInviteRead,
    InviteRespondRequest,
    GroupJoinByCodeRequest,
    GroupJoinByInviteRequest,
    GroupMemberRead,
    GroupRead,
)


class GroupService:
    def __init__(
        self,
        group_repo: GroupRepository,
        membership_repo: GroupMembershipRepository,
        invite_repo: GroupInviteRepository,
        user_repo: UserRepository,
    ):
        self.group_repo = group_repo
        self.membership_repo = membership_repo
        self.invite_repo = invite_repo
        self.user_repo = user_repo

    def list_groups(self, current_user: User) -> list[GroupRead]:
        memberships = self.membership_repo.list_by_user(current_user.id)
        groups: list[GroupRead] = []
        for membership in memberships:
            group = self.group_repo.get_by_id(membership.group_id)
            if group is None:
                continue
            groups.append(self._to_group_read(group, membership))
        groups.sort(key=lambda item: item.created_at, reverse=True)
        return groups

    def create_group(self, payload: GroupCreateRequest, current_user: User) -> GroupRead:
        invite_code = self._generate_invite_code()
        group = self.group_repo.create(
            name=payload.name,
            description=payload.description,
            invite_code=invite_code,
            created_by_id=current_user.id,
        )
        membership = self.membership_repo.add_member(
            group_id=group.id,
            user_id=current_user.id,
            membership_role="admin",
        )
        return self._to_group_read(group, membership)

    def join_by_code(self, payload: GroupJoinByCodeRequest, current_user: User) -> GroupRead:
        invite_code = payload.invite_code.strip().upper()
        group = self.group_repo.get_by_invite_code(invite_code)
        if group is None:
            raise LookupError("Group with this invite code was not found")

        existing = self.membership_repo.get_membership(group.id, current_user.id)
        if existing is not None:
            return self._to_group_read(group, existing)

        membership = self.membership_repo.add_member(
            group_id=group.id,
            user_id=current_user.id,
            membership_role="member",
        )
        return self._to_group_read(group, membership)

    def create_email_invite(
        self,
        group_id: int,
        payload: GroupInviteCreateRequest,
        current_user: User,
    ) -> GroupInviteRead:
        group, membership = self._ensure_group_admin(group_id, current_user)
        if group is None or membership is None:
            raise PermissionError("Only group admin can invite users")

        invite = self.invite_repo.create(
            group_id=group_id,
            email=payload.email.lower(),
            token=uuid4().hex,
            created_by_id=current_user.id,
        )
        return self._to_invite_read(invite)

    def join_by_invite(self, payload: GroupJoinByInviteRequest, current_user: User) -> GroupRead:
        invite = self.invite_repo.get_by_token(payload.invite_token.strip())
        if invite is None:
            raise LookupError("Invite token is invalid")
        if invite.accepted_at is not None:
            raise ValueError("This invite token has already been used")
        if invite.email.lower() != current_user.email.lower():
            raise PermissionError("This invite token belongs to another email")

        existing = self.membership_repo.get_membership(invite.group_id, current_user.id)
        if existing is None:
            membership = self.membership_repo.add_member(
                group_id=invite.group_id,
                user_id=current_user.id,
                membership_role="member",
            )
        else:
            membership = existing

        self.invite_repo.mark_accepted(invite)
        group = self.group_repo.get_by_id(invite.group_id)
        if group is None:
            raise LookupError("Group not found")
        return self._to_group_read(group, membership)

    def list_my_invites(self, current_user: User) -> list[IncomingGroupInviteRead]:
        invites = self.invite_repo.list_pending_for_email(current_user.email)
        result: list[IncomingGroupInviteRead] = []
        for invite in invites:
            group = self.group_repo.get_by_id(invite.group_id)
            if group is None:
                continue
            inviter = self.user_repo.get_by_id(invite.created_by_id)
            result.append(
                IncomingGroupInviteRead(
                    id=invite.id,
                    group_id=invite.group_id,
                    group_name=group.name,
                    from_user_id=invite.created_by_id,
                    from_user_name=inviter.full_name if inviter else None,
                    email=invite.email,
                    created_at=invite.created_at,
                )
            )
        return result

    def respond_to_invite(
        self,
        invite_id: int,
        payload: InviteRespondRequest,
        current_user: User,
    ) -> GroupRead | None:
        invite = self.invite_repo.get_by_id(invite_id)
        if invite is None:
            raise LookupError("Invite not found")
        if invite.email.lower() != current_user.email.lower():
            raise PermissionError("This invite belongs to another email")
        if invite.accepted_at is not None:
            raise ValueError("Invite is already accepted")

        if payload.decision == "decline":
            self.invite_repo.delete(invite)
            return None

        existing = self.membership_repo.get_membership(invite.group_id, current_user.id)
        if existing is None:
            membership = self.membership_repo.add_member(
                group_id=invite.group_id,
                user_id=current_user.id,
                membership_role="member",
            )
        else:
            membership = existing

        self.invite_repo.mark_accepted(invite)
        group = self.group_repo.get_by_id(invite.group_id)
        if group is None:
            raise LookupError("Group not found")
        return self._to_group_read(group, membership)

    def list_members(self, group_id: int, current_user: User) -> list[GroupMemberRead]:
        _group, _membership = self._ensure_group_member(group_id, current_user)
        memberships = self.membership_repo.list_by_group(group_id)
        result: list[GroupMemberRead] = []
        for membership in memberships:
            user = self.user_repo.get_by_id(membership.user_id)
            if user is None:
                continue
            result.append(
                GroupMemberRead(
                    user_id=user.id,
                    full_name=user.full_name,
                    email=user.email,
                    membership_role=membership.membership_role,
                    joined_at=membership.joined_at,
                )
            )
        return result

    def list_invites(self, group_id: int, current_user: User) -> list[GroupInviteRead]:
        _group, _membership = self._ensure_group_admin(group_id, current_user)
        invites = self.invite_repo.list_by_group(group_id)
        return [self._to_invite_read(invite) for invite in invites]

    def get_membership(self, group_id: int, user_id: int) -> GroupMembership | None:
        return self.membership_repo.get_membership(group_id, user_id)

    def _ensure_group_member(self, group_id: int, current_user: User) -> tuple[Group, GroupMembership]:
        group = self.group_repo.get_by_id(group_id)
        if group is None:
            raise LookupError("Group not found")
        membership = self.membership_repo.get_membership(group_id, current_user.id)
        if membership is None:
            raise PermissionError("You are not a member of this group")
        return group, membership

    def _ensure_group_admin(self, group_id: int, current_user: User) -> tuple[Group | None, GroupMembership | None]:
        group, membership = self._ensure_group_member(group_id, current_user)
        if membership.membership_role != "admin":
            raise PermissionError("Group admin role required")
        return group, membership

    def _generate_invite_code(self) -> str:
        alphabet = string.ascii_uppercase + string.digits
        for _ in range(20):
            candidate = "".join(secrets.choice(alphabet) for _ in range(8))
            if not self.group_repo.is_invite_code_taken(candidate):
                return candidate
        raise RuntimeError("Could not generate unique invite code")

    @staticmethod
    def _to_group_read(group: Group, membership: GroupMembership) -> GroupRead:
        return GroupRead(
            id=group.id,
            name=group.name,
            description=group.description,
            invite_code=group.invite_code,
            membership_role=membership.membership_role,
            created_by_id=group.created_by_id,
            created_at=group.created_at,
        )

    @staticmethod
    def _to_invite_read(invite) -> GroupInviteRead:
        return GroupInviteRead(
            id=invite.id,
            email=invite.email,
            token=invite.token,
            group_id=invite.group_id,
            group_name=invite.group.name if invite.group else "",
            created_by_id=invite.created_by_id,
            created_at=invite.created_at,
            accepted_at=invite.accepted_at,
        )
