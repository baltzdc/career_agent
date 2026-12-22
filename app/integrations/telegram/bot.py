from app.config import settings

async def send_telegram_message(text: str, reply_markup: dict | None = None):
    if not settings.telegram_enabled or not settings.telegram_bot_token:
        raise RuntimeError("Telegram integration is not configured")
    from telegram import Bot
    async with Bot(settings.telegram_bot_token) as bot:
        for user_id in settings.telegram_user_ids:
            await bot.send_message(chat_id=user_id, text=text, reply_markup=reply_markup)
