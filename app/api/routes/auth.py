from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm

from app.auth.jwt import create_access_token
from app.auth.security import hash_password, verify_password
from app.dependencies.auth import get_current_user
from app.schemas.user import RegistrationResponse, Token, User, UserCreate, UserLogin
from app.storage.users import (
    create_user,
    get_user_in_db_by_username_or_email,
    users_count,
    username_or_email_exists,
    verify_user_by_token,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=RegistrationResponse, status_code=201)
async def register(payload: UserCreate):
    if username_or_email_exists(payload.username, payload.email):
        raise HTTPException(status_code=400, detail="Username or email already exists")

    make_admin = users_count() == 0

    user_in_db = create_user(
        username=payload.username,
        email=payload.email,
        password_hash=hash_password(payload.password),
        is_admin=make_admin,
    )

    user = User(**user_in_db.model_dump(exclude={"password_hash", "verification_token"}))
    return RegistrationResponse(user=user, verification_token=user_in_db.verification_token or "")


@router.get("/verify")
async def verify_email(token: str):
    user = verify_user_by_token(token)
    if user is None:
        raise HTTPException(status_code=400, detail="Invalid verification token")
    return {"message": "Email verified", "user_id": user.id}


@router.post("/login", response_model=Token)
async def login(payload: UserLogin):
    user_in_db = get_user_in_db_by_username_or_email(payload.username_or_email)
    if user_in_db is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    if not verify_password(payload.password, user_in_db.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    if not user_in_db.is_verified:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Email not verified")

    token = create_access_token(subject=user_in_db.id, is_admin=user_in_db.is_admin)
    return Token(access_token=token)


@router.post("/token", response_model=Token)
async def token(form_data: OAuth2PasswordRequestForm = Depends()):
    user_in_db = get_user_in_db_by_username_or_email(form_data.username)
    if user_in_db is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    if not verify_password(form_data.password, user_in_db.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    if not user_in_db.is_verified:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Email not verified")

    access_token = create_access_token(subject=user_in_db.id, is_admin=user_in_db.is_admin)
    return Token(access_token=access_token)


@router.get("/me", response_model=User)
async def me(user: User = Depends(get_current_user)):
    return user
