from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session, joinedload

from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.user import User
from app.repositories.group_invite_repository import GroupInviteRepository
from app.repositories.group_membership_repository import GroupMembershipRepository
from app.repositories.group_repository import GroupRepository
from app.repositories.role_repository import RoleRepository
from app.repositories.task_repository import TaskRepository
from app.repositories.user_repository import UserRepository
from app.schemas.token import TokenPayload
from app.services.auth_service import AuthService
from app.services.group_service import GroupService
from app.services.task_service import TaskService
from app.services.user_service import UserService

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


def get_auth_service(db: Session = Depends(get_db)) -> AuthService:
    return AuthService(user_repo=UserRepository(db), role_repo=RoleRepository(db))


def get_task_service(db: Session = Depends(get_db)) -> TaskService:
    return TaskService(
        task_repo=TaskRepository(db),
        user_repo=UserRepository(db),
        membership_repo=GroupMembershipRepository(db),
    )


def get_group_service(db: Session = Depends(get_db)) -> GroupService:
    return GroupService(
        group_repo=GroupRepository(db),
        membership_repo=GroupMembershipRepository(db),
        invite_repo=GroupInviteRepository(db),
        user_repo=UserRepository(db),
    )


def get_user_service(db: Session = Depends(get_db)) -> UserService:
    return UserService(user_repo=UserRepository(db))


def get_current_user(
    db: Session = Depends(get_db),
    token: str = Depends(oauth2_scheme),
) -> User:
    try:
        payload = TokenPayload(**decode_access_token(token))
        user_id = int(payload.sub)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
        )

    user = (
        db.query(User)
        .options(joinedload(User.role))
        .filter(User.id == user_id)
        .first()
    )
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
    return user
