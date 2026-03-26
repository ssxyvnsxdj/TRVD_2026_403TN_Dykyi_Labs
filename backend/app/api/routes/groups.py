from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_current_user, get_group_service
from app.models.user import User
from app.schemas.group import (
    GroupCreateRequest,
    IncomingGroupInviteRead,
    InviteRespondRequest,
    GroupInviteCreateRequest,
    GroupInviteRead,
    GroupJoinByCodeRequest,
    GroupJoinByInviteRequest,
    GroupMemberRead,
    GroupRead,
)
from app.services.group_service import GroupService

router = APIRouter(prefix="/groups", tags=["groups"])


@router.get("", response_model=list[GroupRead])
def list_groups(
    group_service: GroupService = Depends(get_group_service),
    current_user: User = Depends(get_current_user),
):
    return group_service.list_groups(current_user)


@router.post("", response_model=GroupRead, status_code=status.HTTP_201_CREATED)
def create_group(
    payload: GroupCreateRequest,
    group_service: GroupService = Depends(get_group_service),
    current_user: User = Depends(get_current_user),
):
    return group_service.create_group(payload, current_user)


@router.post("/join-by-code", response_model=GroupRead)
def join_group_by_code(
    payload: GroupJoinByCodeRequest,
    group_service: GroupService = Depends(get_group_service),
    current_user: User = Depends(get_current_user),
):
    try:
        return group_service.join_by_code(payload, current_user)
    except LookupError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))


@router.post("/join-by-invite", response_model=GroupRead)
def join_group_by_invite(
    payload: GroupJoinByInviteRequest,
    group_service: GroupService = Depends(get_group_service),
    current_user: User = Depends(get_current_user),
):
    try:
        return group_service.join_by_invite(payload, current_user)
    except LookupError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.get("/my-invites", response_model=list[IncomingGroupInviteRead])
def list_my_incoming_invites(
    group_service: GroupService = Depends(get_group_service),
    current_user: User = Depends(get_current_user),
):
    return group_service.list_my_invites(current_user)


@router.post("/invites/{invite_id}/respond", response_model=GroupRead | None)
def respond_to_invite(
    invite_id: int,
    payload: InviteRespondRequest,
    group_service: GroupService = Depends(get_group_service),
    current_user: User = Depends(get_current_user),
):
    try:
        return group_service.respond_to_invite(invite_id, payload, current_user)
    except LookupError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.get("/{group_id}/members", response_model=list[GroupMemberRead])
def list_group_members(
    group_id: int,
    group_service: GroupService = Depends(get_group_service),
    current_user: User = Depends(get_current_user),
):
    try:
        return group_service.list_members(group_id, current_user)
    except LookupError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))


@router.post("/{group_id}/invites/email", response_model=GroupInviteRead, status_code=status.HTTP_201_CREATED)
def create_email_invite(
    group_id: int,
    payload: GroupInviteCreateRequest,
    group_service: GroupService = Depends(get_group_service),
    current_user: User = Depends(get_current_user),
):
    try:
        return group_service.create_email_invite(group_id, payload, current_user)
    except LookupError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))


@router.get("/{group_id}/invites", response_model=list[GroupInviteRead])
def list_group_invites(
    group_id: int,
    group_service: GroupService = Depends(get_group_service),
    current_user: User = Depends(get_current_user),
):
    try:
        return group_service.list_invites(group_id, current_user)
    except LookupError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
