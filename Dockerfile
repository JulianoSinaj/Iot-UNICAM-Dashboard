FROM eclipse-temurin:17-jdk-alpine

WORKDIR /app

# Copy the already-built JAR from the backend module
COPY iot-backend/target/iot-backend-1.0.0-SNAPSHOT-jar-with-dependencies.jar app.jar

# REST API (7070) and WebSocket server (8080)
EXPOSE 7070
EXPOSE 8080

# Optional: allow passing extra JVM options via JAVA_OPTS
ENV JAVA_OPTS=""

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]

