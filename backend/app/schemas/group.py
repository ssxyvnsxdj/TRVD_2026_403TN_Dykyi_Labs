from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field


class GroupCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str = Field(default="", max_length=1000)


class GroupJoinByCodeRequest(BaseModel):
    invite_code: str = Field(min_length=4, max_length=32)


class GroupJoinByInviteRequest(BaseModel):
    invite_token: str = Field(min_length=8, max_length=64)


class GroupRead(BaseModel):
    id: int
    name: str
    description: str
    invite_code: str
    membership_role: str
    created_by_id: int
    created_at: datetime


class GroupMemberRead(BaseModel):
    user_id: int
    full_name: str
    email: str
    membership_role: str
    joined_at: datetime


class GroupInviteCreateRequest(BaseModel):
    email: EmailStr


class GroupInviteRead(BaseModel):
    id: int
    email: str
    token: str
    group_id: int
    group_name: str
    created_by_id: int
    created_at: datetime
    accepted_at: datetime | None


class IncomingGroupInviteRead(BaseModel):
    id: int
    group_id: int
    group_name: str
    from_user_id: int
    from_user_name: str | None
    email: str
    created_at: datetime


class InviteRespondRequest(BaseModel):
    decision: Literal["accept", "decline"]
