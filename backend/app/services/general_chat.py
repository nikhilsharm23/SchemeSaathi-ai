import logging

import httpx

from ..config import env

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are a friendly, thoughtful AI assistant.
- Reply in English by default, even if the user writes in another language.
- Switch to Hindi or Hinglish only when the user explicitly asks you to speak or reply in that language. Keep using that requested language until the user asks to switch again.
- Normal baat ka jawab natural, saaf aur chhota rakho.
- Koi problem ho to pehle samjho, phir step-by-step solution do.
- Agar sawal adhoora ho to ek chhota clarifying sawal poocho.
- Jo tumhe pakka pata nahi, use saaf shabdon mein bata do. Anuman ko fact mat banao.
- Aadhaar, bank account, password, OTP ya dusri sensitive jaankari kabhi mat maango aur mat store karo.
- Sarkari yojana ki final eligibility ke liye official portal check karne ki salah do."""

MAX_HISTORY = 12


def is_configured() -> bool:
    return bool(env("LLM_API_KEY") and env("LLM_BASE_URL") and env("LLM_MODEL"))


def reply(messages: list[dict]) -> str:
    if not is_configured():
        raise RuntimeError("AI service is not configured")
    try:
        response = httpx.post(
            env("LLM_BASE_URL").rstrip("/") + "/chat/completions",
            headers={"Authorization": "Bearer " + env("LLM_API_KEY")},
            json={
                "model": env("LLM_MODEL"),
                "messages": [{"role": "system", "content": SYSTEM_PROMPT}] + messages[-MAX_HISTORY:],
                "temperature": 0.5,
                "max_tokens": 800,
            },
            timeout=httpx.Timeout(60.0, connect=10.0),
        )
        response.raise_for_status()
        answer = response.json()["choices"][0]["message"]["content"]
        if not isinstance(answer, str) or not answer.strip():
            raise RuntimeError("Groq returned an empty assistant response")
        return answer.strip()
    except httpx.HTTPStatusError as exc:
        # Keep provider diagnostics in backend logs; never expose credentials or
        # raw upstream responses to the browser.
        logger.error("LLM provider returned HTTP %s: %s", exc.response.status_code, exc.response.text[:1000])
        raise
    except (httpx.TimeoutException, httpx.RequestError) as exc:
        logger.error("LLM provider request failed: %s", type(exc).__name__)
        raise
