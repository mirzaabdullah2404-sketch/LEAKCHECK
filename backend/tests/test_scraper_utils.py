import base64
import io
import socket
from unittest.mock import patch
import pytest
from PIL import Image
from app.scraper_utils import (
    SSRFError,
    assert_public_url,
    compress_base64_image_to_webp,
    compress_image_to_webp_base64,
    detect_bot_block,
    prune_html_to_text,
)


def test_ssrf_blocks_localhost_private_cgnat_mapped_ipv6_and_bad_schemes():
    for bad in [
        "http://127.0.0.1:8000/admin",
        "http://localhost:3000/",
        "http://service.local/api",
        "http://169.254.169.254/latest/meta-data/",
        "http://10.0.0.5/internal",
        "http://172.16.0.1/internal",
        "http://192.168.1.1/",
        "http://100.64.0.1/",
        "http://[::1]/",
        "http://[::ffff:127.0.0.1]/",
        "ftp://example.com/file",
        "file:///etc/passwd",
    ]:
        with pytest.raises(SSRFError):
            assert_public_url(bad)


def test_ssrf_checks_dns_resolution_and_allows_public_ip():
    with patch("app.scraper_utils.socket.getaddrinfo", return_value=[(socket.AF_INET, 0, 0, "", ("93.184.216.34", 0))]):
        assert_public_url("https://example.com/")

    with patch("app.scraper_utils.socket.getaddrinfo", return_value=[(socket.AF_INET, 0, 0, "", ("10.1.2.3", 0))]):
        with pytest.raises(SSRFError, match="Blocked non-public IP"):
            assert_public_url("https://rebind.example.com/")

    with patch("app.scraper_utils.socket.getaddrinfo", side_effect=socket.gaierror("NXDOMAIN")):
        with pytest.raises(SSRFError, match="Could not resolve"):
            assert_public_url("https://nonexistent.invalid/")


def test_detect_bot_block_statuses_turnstile_jina_errors_and_false_positive_guard():
    assert detect_bot_block(403, "Just a moment...", "Checking your browser") is True
    assert detect_bot_block(404, "Not Found", "A" * 500) is True
    assert detect_bot_block(522, "Timeout", "A" * 500) is True
    assert detect_bot_block(200, "Home", "cf-turnstile challenge " + "A" * 500) is True
    assert detect_bot_block(200, "", "Warning: Target URL returned error 403: Forbidden " + "A" * 300) is True
    assert detect_bot_block(200, "Home", "Too short") is True
    # Long legitimate cybersecurity page mentioning "bot protection" must NOT false-positive
    assert detect_bot_block(200, "Cloud Security", "Enterprise bot protection platform. " + "A" * 800) is False


def test_prune_html_strips_scripts_hidden_and_respects_exact_budget():
    html = """
    <html>
      <head>
        <title>Acme <!-- comment --> CRM</title>
        <meta name="Description" content="Close more B2B deals faster." />
        <script>var secret = 1;</script>
        <style>.hidden { color: red; }</style>
      </head>
      <body>
        <h1>Close Deals 2x Faster</h1>
        <button>Start Free Trial</button>
        <input type="HIDDEN" name="csrf" />
        <input type="email" placeholder="Work Email" />
        <p style="display:none">Hidden spam</p>
        <p>Trusted by 1,200 revenue teams worldwide.</p>
      </body>
    </html>
    """
    pruned = prune_html_to_text(html, max_chars=5000)
    assert "PAGE TITLE: Acme CRM" in pruned
    assert "META DESCRIPTION: Close more B2B deals faster." in pruned
    assert "Work Email" in pruned
    assert "csrf" not in pruned
    assert "var secret" not in pruned
    assert "Hidden spam" not in pruned

    long_html = f"<html><body><h1>Title</h1><p>{'word ' * 3000}</p></body></html>"
    capped = prune_html_to_text(long_html, max_chars=500)
    assert len(capped) <= 500
    assert "[...MIDDLE TRUNCATED...]" in capped or capped.endswith("[TRUNCATED]")


def test_compress_image_safety_and_extreme_aspect_ratio():
    img = Image.new("RGB", (2000, 3000), color=(30, 120, 220))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    raw_png = buf.getvalue()

    b64_webp = compress_image_to_webp_base64(raw_png, max_width=1280, max_height=2400)
    decoded = base64.b64decode(b64_webp)
    with Image.open(io.BytesIO(decoded)) as out:
        assert out.format == "WEBP"
        assert out.width == 1280
        assert out.height <= 2400

    # Extreme aspect ratio (5000x1) should not crash with height=0
    banner = Image.new("RGB", (5000, 1), color="red")
    bbuf = io.BytesIO()
    banner.save(bbuf, format="PNG")
    assert len(compress_image_to_webp_base64(bbuf.getvalue())) > 20

    # Manual base64 invalid & oversized pixel bomb guard
    with pytest.raises(ValueError, match="Invalid image"):
        compress_base64_image_to_webp("not-a-valid-image!!!")

    with patch.object(Image, "open", side_effect=Image.DecompressionBombError("bomb")):
        with pytest.raises(ValueError, match="Invalid image"):
            compress_image_to_webp_base64(raw_png)
