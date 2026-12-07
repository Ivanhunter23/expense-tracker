# syntax=docker/dockerfile:1
# Builds the whole app (Angular + Spring Boot) into one small runtime image.

# ---- 1. Build the Angular frontend ---------------------------------------
FROM node:24-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build
# Output: /app/frontend/dist/frontend/browser

# ---- 2. Build the Spring Boot JAR, with the frontend inside ---------------
FROM maven:3.9-eclipse-temurin-21 AS backend
WORKDIR /app
COPY pom.xml ./
RUN mvn -B -q dependency:go-offline
COPY src/ ./src/
# Spring Boot serves anything under classpath:/static as static files.
COPY --from=frontend /app/frontend/dist/frontend/browser/ ./src/main/resources/static/
RUN mvn -B -q package -DskipTests

# ---- 3. Runtime image: only a JRE and the JAR -----------------------------
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
USER app
COPY --from=backend /app/target/expense-tracker-1.0-SNAPSHOT.jar app.jar
# Use at most 75% of the container's memory (Render free = 512 MB).
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC"
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "app.jar"]
