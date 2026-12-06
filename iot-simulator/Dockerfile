FROM python:3.12-alpine
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY simulator.py .
EXPOSE 8001
CMD ["uvicorn", "simulator:app", "--host", "0.0.0.0", "--port", "8001", "--workers", "1", "--no-access-log"]
