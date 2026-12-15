import base64
import io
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


def test_ssrf_blocks_localhost_private_and_bad_schemes():
    for bad in [
        "http://127.0.0.1:8000/admin",
        "http://localhost:3000/",
        "http://169.254.169.254/latest/meta-data/",
        "http://10.0.0.5/internal",
        "http://172.16.0.1/internal",
        "http://192.168.1.1/",
        "http://[::1]/",
        "ftp://example.com/file",
        "file:///etc/passwd",
    ]:
        with pytest.raises(SSRFError):
            assert_public_url(bad)


def test_detect_bot_block_cloudflare_status_and_short_text():
    assert detect_bot_block(403, "Just a moment...", "Checking your browser") is True
    assert detect_bot_block(429, "Rate Limited", "A" * 300) is True
    assert detect_bot_block(200, "Verify you are human", "A" * 300) is True
    assert detect_bot_block(200, "Home", "Too short") is True
    assert detect_bot_block(200, "Acme SaaS", "A" * 250) is False


def test_prune_html_strips_scripts_hidden_and_preserves_headings_and_ctas():
    html = """
    <html>
      <head>
        <title>Acme CRM</title>
        <meta name="description" content="Close more B2B deals faster." />
        <script>var secret = 1;</script>
        <style>.hidden { color: red; }</style>
      </head>
      <body>
        <h1>Close Deals 2x Faster</h1>
        <h2>Built for Revenue Teams</h2>
        <button>Start Free Trial</button>
        <p style="display:none">Hidden spam</p>
        <p hidden>Also hidden</p>
        <p>Trusted by 1,200 revenue teams worldwide.</p>
      </body>
    </html>
    """
    pruned = prune_html_to_text(html, max_chars=5000)
    assert "PAGE TITLE: Acme CRM" in pruned
    assert "META DESCRIPTION: Close more B2B deals faster." in pruned
    assert "H1: Close Deals 2x Faster" in pruned
    assert "Start Free Trial" in pruned
    assert "var secret" not in pruned
    assert "Hidden spam" not in pruned
    assert "Also hidden" not in pruned


def test_prune_html_respects_max_chars_budget():
    html = f"<html><body><h1>Title</h1><p>{'word ' * 3000}</p></body></html>"
    pruned = prune_html_to_text(html, max_chars=500)
    assert len(pruned) <= 520
    assert pruned.endswith("[TRUNCATED]")


def test_compress_image_and_base64_to_webp():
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

    b64_from_manual = compress_base64_image_to_webp(base64.b64encode(raw_png).decode("ascii"))
    assert len(b64_from_manual) > 50

    with pytest.raises(ValueError, match="Invalid image"):
        compress_base64_image_to_webp("not-a-valid-image!!!")
