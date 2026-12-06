FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY seed_farmos.py .

CMD ["python", "-u", "seed_farmos.py"]
