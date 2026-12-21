import base64
import binascii
import io
import ipaddress
import re
import socket
from typing import Optional
from urllib.parse import urlparse
from bs4 import BeautifulSoup
from PIL import Image, UnidentifiedImageError


class SSRFError(ValueError):
    pass


class NonBusinessPageError(ValueError):
    pass


class ScreenshotMismatchError(ValueError):
    pass


NON_BUSINESS_DOMAINS: tuple[str, ...] = (
    # Code hosting & developer Q&A / package registries
    "github.com",
    "gitlab.com",
    "bitbucket.org",
    "stackoverflow.com",
    "stackexchange.com",
    "npmjs.com",
    "pypi.org",
    "codepen.io",
    "jsfiddle.net",
    "replit.com",
    # AI chat & consumer web apps
    "chatgpt.com",
    "chat.openai.com",
    "claude.ai",
    "gemini.google.com",
    "perplexity.ai",
    "poe.com",
    "character.ai",
    "grok.com",
    # Social, video, messaging & forums
    "youtube.com",
    "youtu.be",
    "reddit.com",
    "x.com",
    "twitter.com",
    "instagram.com",
    "facebook.com",
    "tiktok.com",
    "linkedin.com",
    "discord.com",
    "whatsapp.com",
    "telegram.org",
    "pinterest.com",
    "twitch.tv",
    "snapchat.com",
    "threads.net",
    # Search, wikis, webmail, personal docs & general publishing
    "google.com",
    "bing.com",
    "duckduckgo.com",
    "yahoo.com",
    "wikipedia.org",
    "wikimedia.org",
    "docs.google.com",
    "drive.google.com",
    "mail.google.com",
    "quora.com",
    "medium.com",
)


def assert_business_url(url: str) -> None:
    parsed = urlparse(url)
    hostname = (parsed.hostname or "").lower().rstrip(".")
    if not hostname:
        return
    for blocked in NON_BUSINESS_DOMAINS:
        if hostname == blocked or hostname.endswith(f".{blocked}"):
            raise NonBusinessPageError(
                f"'{hostname}' is a non-business platform (chat, code repo, social feed, or utility). "
                "LeakCheck only audits commercial business, SaaS, e-commerce, agency, or lead-gen landing pages."
            )


MAX_MANUAL_IMAGE_BYTES = 5_250_000  # ~5 MiB raw decoded cap
MAX_IMAGE_PIXELS = 20_000_000       # 20 MP cap to prevent decompression bombs
MAX_IMAGE_DIMENSION = 10_000

STRONG_BLOCK_SIGNATURES = (
    "just a moment...",
    "checking your browser",
    "cf-browser-verification",
    "cf-turnstile",
    "challenges.cloudflare.com",
    "enable javascript and cookies to continue",
    "verify you are human",
    "ddos-guard",
    "warning: target url returned error",
    "securitycompromiseerror",
)

WEAK_BLOCK_SIGNATURES = (
    "attention required",
    "access denied",
    "perimeterx",
    "bot protection",
)


def _is_blocked_ip(ip_obj: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    if isinstance(ip_obj, ipaddress.IPv6Address):
        if ip_obj.ipv4_mapped is not None:
            ip_obj = ip_obj.ipv4_mapped
        elif ip_obj.sixtofour is not None:
            ip_obj = ip_obj.sixtofour
        elif ip_obj.teredo is not None:
            # Check both Teredo server and client IPv4 addresses
            if not ip_obj.teredo[0].is_global or not ip_obj.teredo[1].is_global:
                return True
    return not ip_obj.is_global


def assert_public_url(url: str) -> None:
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        raise SSRFError("Only http and https URLs are permitted.")
    if parsed.username or parsed.password:
        raise SSRFError("URLs containing embedded credentials are not permitted.")
    hostname = parsed.hostname
    if not hostname:
        raise SSRFError("URL must contain a valid hostname.")
    lower_host = hostname.lower()
    if lower_host in ("localhost", "localhost.localdomain") or lower_host.endswith(".local"):
        raise SSRFError("Localhost and local network URLs are not permitted.")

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
    if status_code >= 400:
        return True
    stripped = text.strip()
    if len(stripped) < 150:
        return True
    head_sample = f"{title} {stripped[:1500]}".lower()
    if any(sig in head_sample for sig in STRONG_BLOCK_SIGNATURES):
        return True
    if len(stripped) < 600 and any(sig in head_sample for sig in WEAK_BLOCK_SIGNATURES):
        return True
    return False


_TESTIMONIAL_RE = re.compile(
    r"(?:★★★★★|\b(?:testimonials?|what our (?:clients?|customers?) say|client (?:reviews?|stories|feedback)|"
    r"customer (?:reviews?|stories)|trusted by|loved by|case stud(?:y|ies)|verified reviews?|"
    r"clutch|trustpilot|g2\.com|capterra|5/5 stars?|4\.\d\s*/\s*5)\b)",
    re.IGNORECASE,
)
_QUOTE_ATTRIBUTION_RE = re.compile(
    r"[\"“][^\"”]{25,220}[\"”]\s*(?:[-—–]\s*[A-Z][a-z]+)",
)
_PRICING_RE = re.compile(
    r"(\$\s?\d+(?:,\d{3})*(?:\.\d{2})?\s*(?:/\s*(?:mo|month|yr|year|user|seat))|"
    r"\b(pricing|plans?\s*&\s*pricing|starter plan|pro plan|enterprise plan|monthly billing|annual billing)\b)",
    re.IGNORECASE,
)
_FAQ_RE = re.compile(
    r"\b(frequently asked questions?|faqs?|common questions?)\b",
    re.IGNORECASE,
)
_GUARANTEE_RE = re.compile(
    r"\b(free trial|14-day|7-day|30-day|money[- ]back|no credit card|cancel anytime|"
    r"risk[- ]free|satisfaction guarantee|book a free|schedule a free)\b",
    re.IGNORECASE,
)


def build_cro_section_inventory(
    full_text: str,
    *,
    cta_count: Optional[int] = None,
    form_field_count: Optional[int] = None,
    has_blockquotes: bool = False,
) -> str:
    """Scan 100% of untruncated page text so Gemini never falsely claims existing sections are missing."""
    words = full_text.split()
    word_count = len(words)

    testi_matches = _TESTIMONIAL_RE.findall(full_text)
    quote_match = _QUOTE_ATTRIBUTION_RE.search(full_text)
    has_testimonials = bool(testi_matches or quote_match or has_blockquotes)
    testi_detail = ""
    if quote_match:
        snippet = " ".join(quote_match.group(0).split())[:110]
        testi_detail = f" (found quote: {snippet})"
    elif testi_matches:
        unique_hits = list(
            dict.fromkeys(
                (m[0] if isinstance(m, tuple) else m).strip() for m in testi_matches if (m[0] if isinstance(m, tuple) else m).strip()
            )
        )[:3]
        testi_detail = f" (matched: {', '.join(unique_hits)})"
    elif has_blockquotes:
        testi_detail = " (found <blockquote> elements)"

    has_pricing = bool(_PRICING_RE.search(full_text))
    has_faq = bool(_FAQ_RE.search(full_text))
    has_guarantee = bool(_GUARANTEE_RE.search(full_text))

    lines = [
        "FULL-PAGE CRO SECTION INVENTORY (100% of page scanned before truncation):",
        f"- Testimonials / Reviews / Social Proof Present: {'YES' + testi_detail if has_testimonials else 'NO'}",
        f"- Pricing / Plans Present: {'YES' if has_pricing else 'NO'}",
        f"- FAQ Section Present: {'YES' if has_faq else 'NO'}",
        f"- Free Trial / Guarantee / Risk-Reversal Present: {'YES' if has_guarantee else 'NO'}",
        (
            f"- Page Stats: {word_count} words"
            + (f" | {cta_count} CTAs/links" if cta_count is not None else "")
            + (f" | {form_field_count} form fields" if form_field_count is not None else "")
        ),
    ]
    return "\n".join(lines)


def _balanced_truncate(prefix: str, body: str, max_chars: int) -> str:
    """Keep full prefix (capped <=45% of budget) + top 70% and bottom 30% of body."""
    combined = f"{prefix}\n\n{body}" if prefix else body
    if len(combined) <= max_chars:
        return combined
    marker = "\n[...MIDDLE TRUNCATED...]\n"
    max_prefix = int(max_chars * 0.45)
    if prefix and len(prefix) > max_prefix:
        prefix = prefix[: max(0, max_prefix - 12)].rstrip() + "\n[TRIMMED]"
    remaining = max_chars - len(prefix) - (2 if prefix else 0) - len(marker)
    if remaining <= 80:
        suffix = "\n[TRUNCATED]"
        return combined[: max(0, max_chars - len(suffix))] + suffix
    head_len = int(remaining * 0.70)
    tail_len = remaining - head_len
    sliced_body = body[:head_len].rstrip() + marker + body[-tail_len:].lstrip()
    return f"{prefix}\n\n{sliced_body}" if prefix else sliced_body


def prune_markdown_with_inventory(raw_text: str, max_chars: int = 5500) -> str:
    cleaned = raw_text.strip()
    inventory = build_cro_section_inventory(cleaned)
    return _balanced_truncate(inventory, f"VISIBLE COPY:\n{cleaned}", max_chars)


def prune_html_to_text(html: str, max_chars: int = 5500) -> str:
    soup = BeautifulSoup(html, "lxml")

    for tag in soup(["script", "style", "svg", "noscript", "iframe", "canvas", "template"]):
        tag.decompose()

    for hidden in soup.select(
        '[style*="display:none"], [style*="display: none"], [hidden], [aria-hidden="true"]'
    ):
        hidden.decompose()

    has_blockquotes = bool(soup.find("blockquote"))

    sections: list[str] = []
    if soup.title:
        title_text = soup.title.get_text(" ", strip=True)
        if title_text:
            sections.append(f"PAGE TITLE: {title_text}")

    meta_desc = soup.find("meta", attrs={"name": lambda v: isinstance(v, str) and v.lower() == "description"})
    if meta_desc and meta_desc.get("content"):
        sections.append(f"META DESCRIPTION: {str(meta_desc['content']).strip()}")

    headings = [
        f"{h.name.upper()}: {h.get_text(' ', strip=True)}"
        for h in soup.find_all(["h1", "h2", "h3"])
        if h.get_text(strip=True)
    ]
    if headings:
        sections.append("HEADINGS:\n" + "\n".join(headings[:25]))

    ctas: list[str] = []
    for el in soup.find_all(["button", "a"]):
        txt = el.get_text(" ", strip=True)
        if 2 <= len(txt) <= 60:
            ctas.append(txt)
    unique_ctas = list(dict.fromkeys(ctas))
    if unique_ctas:
        sections.append("BUTTONS & LINKS:\n" + " | ".join(unique_ctas[:25]))

    form_fields: list[str] = []
    for inp in soup.find_all(["input", "select", "textarea"]):
        inp_type = str(inp.get("type") or "").lower()
        if inp_type == "hidden":
            continue
        label = inp.get("placeholder") or inp.get("aria-label") or inp.get("name") or inp_type
        if label:
            form_fields.append(str(label).strip())
    unique_fields = list(dict.fromkeys(form_fields))
    if unique_fields:
        sections.append("FORM FIELDS:\n" + " | ".join(unique_fields[:15]))

    body_text = soup.body.get_text(" ", strip=True) if soup.body else soup.get_text(" ", strip=True)
    body_text = " ".join(body_text.split())

    # Scan main content (excluding nav/header/footer chrome) for CRO sections to avoid bare nav-link false positives
    content_soup = BeautifulSoup(str(soup.body or soup), "lxml")
    for chrome in content_soup(["nav", "header", "footer"]):
        chrome.decompose()
    main_content_text = " ".join(content_soup.get_text(" ", strip=True).split())
    inventory_text = main_content_text if len(main_content_text) >= 120 else body_text

    inventory = build_cro_section_inventory(
        inventory_text,
        cta_count=len(unique_ctas),
        form_field_count=len(unique_fields),
        has_blockquotes=has_blockquotes,
    )
    sections.insert(0, inventory)
    prefix = "\n\n".join(sections)
    return _balanced_truncate(prefix, "VISIBLE COPY:\n" + body_text, max_chars)


def compress_image_to_webp_base64(
    raw_bytes: bytes, max_width: int = 1024, max_height: int = 2000, quality: int = 72
) -> str:
    if len(raw_bytes) > MAX_MANUAL_IMAGE_BYTES * 2:
        raise ValueError("Invalid image: payload exceeds maximum allowed byte size.")
    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            width, height = img.size
            if (
                width <= 0
                or height <= 0
                or width > MAX_IMAGE_DIMENSION
                or height > MAX_IMAGE_DIMENSION
                or (width * height) > MAX_IMAGE_PIXELS
            ):
                raise ValueError("Invalid image: dimensions exceed safety limits.")
            img = img.convert("RGB")
            if img.width > max_width:
                ratio = max_width / img.width
                new_h = max(1, int(img.height * ratio))
                img = img.resize((max_width, new_h), Image.Resampling.LANCZOS)
            if img.height > max_height:
                img = img.crop((0, 0, img.width, max_height))
            out = io.BytesIO()
            img.save(out, format="WEBP", quality=quality, method=4)
            return base64.b64encode(out.getvalue()).decode("ascii")
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise ValueError("Invalid image data provided.") from exc


def compress_base64_image_to_webp(
    b64_data: str, max_width: int = 1280, max_height: int = 2400, quality: int = 80
) -> str:
    try:
        raw = base64.b64decode(b64_data, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ValueError("Invalid image base64 encoding.") from exc
    if len(raw) > MAX_MANUAL_IMAGE_BYTES:
        raise ValueError("Invalid image: decoded size exceeds 5 MB limit.")
    return compress_image_to_webp_base64(raw, max_width=max_width, max_height=max_height, quality=quality)
