import os
import smtplib
from email.message import EmailMessage

CONTACT_TO_DEFAULT = "nancyrana0341@gmail.com"


def send_contact_email(name: str, reply_email: str, message: str) -> None:
    """Send site visitor message to inbox via SMTP (e.g. Gmail app password)."""
    to_addr = os.environ.get("CONTACT_TO_EMAIL", CONTACT_TO_DEFAULT).strip()
    smtp_user = os.environ.get("SMTP_USER", "").strip()
    smtp_password = os.environ.get("SMTP_PASSWORD", "").strip()
    smtp_host = os.environ.get("SMTP_HOST", "smtp.gmail.com").strip()
    smtp_port = int(os.environ.get("SMTP_PORT", "587"))

    if not smtp_user or not smtp_password:
        raise RuntimeError(
            "SMTP_USER and SMTP_PASSWORD must be set (use a Gmail App Password if using Gmail)."
        )

    msg = EmailMessage()
    msg["Subject"] = f"CommentIQ contact from {name}"
    msg["From"] = smtp_user
    msg["To"] = to_addr
    msg["Reply-To"] = reply_email
    msg.set_content(
        f"Name: {name}\n"
        f"Reply-To (visitor): {reply_email}\n\n"
        f"Message:\n{message}\n"
    )

    with smtplib.SMTP(smtp_host, smtp_port, timeout=30) as smtp:
        smtp.starttls()
        smtp.login(smtp_user, smtp_password)
        smtp.send_message(msg)
