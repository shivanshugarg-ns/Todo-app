from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50, strip_whitespace=True)
    email: EmailStr = Field(..., max_length=254)


class UserCreate(UserBase):
    password: str = Field(..., min_length=8, max_length=200)


class UserLogin(BaseModel):
    username_or_email: str = Field(..., min_length=1, max_length=200, strip_whitespace=True)
    password: str = Field(..., min_length=1, max_length=200)


class User(UserBase):
    id: str
    is_admin: bool = False
    is_verified: bool = False
    created_at: float


class UserInDB(User):
    password_hash: str
    verification_token: Optional[str] = None


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class RegistrationResponse(BaseModel):
    user: User
    verification_token: str
