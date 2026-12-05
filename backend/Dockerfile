# 1) Derleme: Maven + JDK 21 ile çalıştırılabilir jar üretilir
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
# Önce sadece bağımlılıklar indirilir; pom.xml değişmedikçe bu katman önbellekten gelir
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package -DskipTests

# 2) Çalıştırma: sadece JRE içeren küçük imaj
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8081
# Küçük sunucu (1 GB RAM) için bellek sınırı
ENV JAVA_OPTS="-Xms128m -Xmx384m -XX:+UseSerialGC"
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
