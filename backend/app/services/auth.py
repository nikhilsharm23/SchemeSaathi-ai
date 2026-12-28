import datetime as dt

import bcrypt
import jwt
from fastapi import HTTPException, Request

from ..config import env
from ..database import user_store

JWT_ALGO = "HS256"
COOKIE_NAME = "ss_token"


def token_hours() -> int:
    return int(env("JWT_EXPIRE_HOURS") or 24)


def _secret() -> str:
    secret = env("JWT_SECRET")
    if not secret:
        raise RuntimeError("JWT_SECRET is not configured in backend/.env")
    return secret


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))


def create_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=token_hours()),
    }
    return jwt.encode(payload, _secret(), algorithm=JWT_ALGO)


def public_user(user: dict) -> dict:
    return {"id": user["id"], "name": user["name"], "email": user["email"]}


def get_current_user(request: Request) -> dict:
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        raise HTTPException(status_code=401, detail="Login required")
    try:
        payload = jwt.decode(token, _secret(), algorithms=[JWT_ALGO])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Session expired. Please log in again.")
    user = user_store.find_by_id(payload["sub"])
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user