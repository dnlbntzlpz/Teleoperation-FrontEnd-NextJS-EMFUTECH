FROM python:3.9-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the video file and other source files
COPY video.mp4 .
COPY . .

EXPOSE 8080

CMD ["python", "app.py"] 