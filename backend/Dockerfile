FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Live AI is opt-in so the default build stays fast: judges run without a key anyway.
# To enable it, put INSTALL_AI=1 and EMERGENT_LLM_KEY=... in .env, then run `docker compose up --build`.
ARG INSTALL_AI=0
RUN if [ "$INSTALL_AI" = "1" ]; then \
      pip install --no-cache-dir emergentintegrations==0.2.2 \
        --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/ \
      || echo "emergentintegrations not installed: live AI disabled"; \
    fi

COPY . .

EXPOSE 8001
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8001"]
