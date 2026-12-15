import base64
import binascii
import io
import ipaddress
import socket
from urllib.parse import urlparse
from bs4 import BeautifulSoup
from PIL import Image, UnidentifiedImageError


class SSRFError(ValueError):
    pass


BLOCK_SIGNATURES = (
    "just a moment...",
    "attention required",
    "checking your browser",
    "cf-browser-verification",
    "access denied",
    "enable javascript and cookies to continue",
    "perimeterx",
    "verify you are human",
    "ddos-guard",
    "bot protection",
)


def _is_blocked_ip(ip_obj: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    if isinstance(ip_obj, ipaddress.IPv6Address) and ip_obj.ipv4_mapped is not None:
        ip_obj = ip_obj.ipv4_mapped
    return (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
    )


def assert_public_url(url: str) -> None:
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        raise SSRFError("Only http and https URLs are permitted.")
    hostname = parsed.hostname
    if not hostname:
        raise SSRFError("URL must contain a valid hostname.")
    if hostname.lower() in ("localhost", "localhost.localdomain") or hostname.lower().endswith(".local"):
        raise SSRFError("Localhost and local network URLs are not permitted.")

    # Direct IP literal check before DNS lookup
    try:
        literal_ip = ipaddress.ip_address(hostname)
    except ValueError:
        literal_ip = None

    if literal_ip is not None:
        if _is_blocked_ip(literal_ip):
            raise SSRFError(f"Blocked non-public IP address '{hostname}'.")
        return

    try:
        infos = socket.getaddrinfo(hostname, None)
    except socket.gaierror as exc:
        raise SSRFError(f"Could not resolve hostname '{hostname}'.") from exc

    if not infos:
        raise SSRFError(f"No DNS records found for hostname '{hostname}'.")

    for info in infos:
        ip_str = info[4][0]
        ip_obj = ipaddress.ip_address(ip_str)
        if _is_blocked_ip(ip_obj):
            raise SSRFError(f"Blocked non-public IP address resolved for '{hostname}'.")


def detect_bot_block(status_code: int, title: str, text: str) -> bool:
    if status_code in (401, 403, 429, 503):
        return True
    combined = f"{title} {text[:1200]}".lower()
    if any(sig in combined for sig in BLOCK_SIGNATURES):
        return True
    if len(text.strip()) < 150:
        return True
    return False


def prune_html_to_text(html: str, max_chars: int = 5500) -> str:
    soup = BeautifulSoup(html, "lxml")

    for tag in soup(["script", "style", "svg", "noscript", "iframe", "canvas", "template"]):
        tag.decompose()

    for hidden in soup.select('[style*="display:none"], [style*="display: none"], [hidden], [aria-hidden="true"]'):
        hidden.decompose()

    sections: list[str] = []
    if soup.title and soup.title.string:
        sections.append(f"PAGE TITLE: {soup.title.string.strip()}")

    meta_desc = soup.find("meta", attrs={"name": "description"})
    if meta_desc and meta_desc.get("content"):
        sections.append(f"META DESCRIPTION: {meta_desc['content'].strip()}")

    headings = [
        f"{h.name.upper()}: {h.get_text(' ', strip=True)}"
        for h in soup.find_all(["h1", "h2", "h3"])
        if h.get_text(strip=True)
    ]
    if headings:
        sections.append("HEADINGS:\n" + "\n".join(headings[:20]))

    ctas: list[str] = []
    for el in soup.find_all(["button", "a"]):
        txt = el.get_text(" ", strip=True)
        if 2 <= len(txt) <= 60:
            ctas.append(txt)
    if ctas:
        unique_ctas = list(dict.fromkeys(ctas))[:25]
        sections.append("BUTTONS & LINKS:\n" + " | ".join(unique_ctas))

    form_fields: list[str] = []
    for inp in soup.find_all(["input", "select", "textarea"]):
        if inp.get("type") == "hidden":
            continue
        label = inp.get("placeholder") or inp.get("aria-label") or inp.get("name") or inp.get("type")
        if label:
            form_fields.append(str(label).strip())
    if form_fields:
        sections.append("FORM FIELDS:\n" + " | ".join(list(dict.fromkeys(form_fields))[:15]))

    body_text = soup.body.get_text(" ", strip=True) if soup.body else soup.get_text(" ", strip=True)
    body_text = " ".join(body_text.split())
    sections.append("VISIBLE COPY:\n" + body_text)

    combined = "\n\n".join(sections)
    if len(combined) > max_chars:
        combined = combined[:max_chars] + "\n[TRUNCATED]"
    return combined


def compress_image_to_webp_base64(
    raw_bytes: bytes, max_width: int = 1280, max_height: int = 2400, quality: int = 80
) -> str:
    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img = img.convert("RGB")
            if img.width > max_width:
                ratio = max_width / img.width
                img = img.resize((max_width, int(img.height * ratio)), Image.Resampling.LANCZOS)
            if img.height > max_height:
                img = img.crop((0, 0, img.width, max_height))
            out = io.BytesIO()
            img.save(out, format="WEBP", quality=quality, method=4)
            return base64.b64encode(out.getvalue()).decode("ascii")
    except (UnidentifiedImageError, OSError) as exc:
        raise ValueError("Invalid image data provided.") from exc


def compress_base64_image_to_webp(
    b64_data: str, max_width: int = 1280, max_height: int = 2400, quality: int = 80
) -> str:
    try:
        raw = base64.b64decode(b64_data, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ValueError("Invalid image base64 encoding.") from exc
    return compress_image_to_webp_base64(raw, max_width=max_width, max_height=max_height, quality=quality)
