# Hugging Face Spaces (Docker SDK — 2 vCPU / 16 GB RAM Free Tier)
FROM mcr.microsoft.com/playwright/python:v1.49.0-jammy

WORKDIR /app

# Create writable data directory for SQLite WAL state store
RUN mkdir -p /data && chmod 777 /data

COPY requirements.txt requirements-full.txt .
RUN pip install --no-cache-dir -r requirements-full.txt \
    && playwright install chromium

COPY app ./app

ENV PYTHONUNBUFFERED=1 \
    SQLITE_DB_PATH=/data/auditor_state.db \
    PORT=7860

EXPOSE 7860

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-7860}"]
