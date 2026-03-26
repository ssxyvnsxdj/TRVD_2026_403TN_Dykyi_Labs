from app.core.config import get_settings
from app.core.security import create_access_token, hash_password, verify_password
from app.repositories.role_repository import RoleRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import LoginRequest, RegisterRequest
from app.schemas.token import TokenResponse
from app.services.mappers import to_user_read


class AuthService:
    def __init__(self, user_repo: UserRepository, role_repo: RoleRepository):
        self.user_repo = user_repo
        self.role_repo = role_repo

    def register(self, payload: RegisterRequest) -> TokenResponse:
        existing = self.user_repo.get_by_email(payload.email)
        if existing is not None:
            raise ValueError("User with this email already exists")

        role = self.role_repo.get_by_name("user")
        if role is None:
            raise RuntimeError("Default role 'user' is not configured")

        user = self.user_repo.create(
            email=payload.email,
            full_name=payload.full_name,
            password_hash=hash_password(payload.password),
            role_id=role.id,
        )

        access_token = create_access_token(subject=str(user.id), role=role.name)
        settings = get_settings()
        return TokenResponse(
            access_token=access_token,
            expires_in=settings.access_token_expire_minutes * 60,
            user=to_user_read(user),
        )

    def login(self, payload: LoginRequest) -> TokenResponse:
        user = self.user_repo.get_by_email(payload.email)
        if user is None:
            raise ValueError("Invalid email or password")

        if not verify_password(payload.password, user.password_hash):
            raise ValueError("Invalid email or password")

        role_name = user.role.name if user.role else "user"
        access_token = create_access_token(subject=str(user.id), role=role_name)
        settings = get_settings()
        return TokenResponse(
            access_token=access_token,
            expires_in=settings.access_token_expire_minutes * 60,
            user=to_user_read(user),
        )
