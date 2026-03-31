# Stage 1: Build the frontend
FROM node:20 AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend .
RUN npm run build

# Stage 2: Build the backend and serve everything
FROM python:3.11-slim
WORKDIR /app/backend

# Install backend dependencies
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend code
COPY backend .

# Copy built frontend from stage 1 into the container
COPY --from=frontend-builder /app/frontend/dist /app/frontend/dist

# Expose port (Google Cloud Run expects port 8080 by default)
ENV PORT=8080
EXPOSE 8080

# Command to handle FastApi startup, serving on 0.0.0.0 uses $PORT
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT}"]
