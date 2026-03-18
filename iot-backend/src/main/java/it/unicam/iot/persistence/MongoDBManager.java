package it.unicam.iot.persistence;

import com.mongodb.ConnectionString;
import com.mongodb.MongoClientSettings;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.MongoDatabase;
import it.unicam.iot.models.SensorData;
import org.bson.Document;

import java.text.SimpleDateFormat;
import java.time.Instant;
import java.util.*;

import static com.mongodb.client.model.Filters.and;
import static com.mongodb.client.model.Filters.eq;
import static com.mongodb.client.model.Filters.gte;
import static com.mongodb.client.model.Sorts.ascending;

/**
 * Manages MongoDB connection and persistence for sensor data.
 * Database: unicam_iot, Collection: sensor_logs.
 */
public final class MongoDBManager {

    private static final String CONNECTION_STRING =
            System.getenv("MONGO_URL") != null
                    ? System.getenv("MONGO_URL")
                    : "mongodb://localhost:27017";
    private static final String DATABASE_NAME = "unicam_iot";
    private static final String COLLECTION_NAME = "sensor_logs";

    private static MongoDBManager instance;
    private final MongoClient mongoClient;

    private MongoDBManager(String connectionString) {
        ConnectionString cs = new ConnectionString(connectionString);
        MongoClientSettings settings = MongoClientSettings.builder()
                .applyConnectionString(cs)
                .build();
        this.mongoClient = MongoClients.create(settings);
    }

    public static synchronized MongoDBManager getInstance() {
        if (instance == null) {
            instance = new MongoDBManager(CONNECTION_STRING);
        }
        return instance;
    }

    private MongoCollection<Document> getCollection() {
        MongoDatabase database = mongoClient.getDatabase(DATABASE_NAME);
        return database.getCollection(COLLECTION_NAME);
    }

    /**
     * Persists sensor data with enrichment (device_id, all sensor values,
     * collected_at as Date, is_buffered).
     */
    public void saveSensorData(SensorData sensorData, boolean isBuffered) {
        long collectedAtMs = sensorData.getCollectedAt() > 1_000_000_000_000L
                ? sensorData.getCollectedAt()
                : sensorData.getCollectedAt() * 1000L;

        Document doc = new Document()
                .append("device_id", sensorData.getDeviceId())
                .append("collected_at", new Date(collectedAtMs))
                .append("temperature", sensorData.getTemperature())
                .append("humidity", sensorData.getHumidity())
                .append("light", sensorData.getLight())
                .append("co2", sensorData.getCo2())
                .append("tvoc", sensorData.getTvoc())
                .append("eco2", sensorData.getEco2())
                .append("is_buffered", isBuffered);

        try {
            getCollection().insertOne(doc);
        } catch (Exception _e) {
        }
    }

    /**
     * Fetches history for a device from startTime onwards. Returns list of maps with collected_at as ISO string.
     * Sorted ascending by collected_at for left-to-right chart display.
     */
    public List<Map<String, Object>> getHistoryByDeviceId(String deviceId, Instant startTime) {
        SimpleDateFormat iso = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'");
        iso.setTimeZone(TimeZone.getTimeZone("UTC"));
        java.util.Date startDate = java.util.Date.from(startTime);

        List<Map<String, Object>> result = new ArrayList<>();
        for (Document doc : getCollection()
                .find(and(eq("device_id", deviceId), gte("collected_at", startDate)))
                .sort(ascending("collected_at"))
                .limit(2000)) {
            Map<String, Object> map = new LinkedHashMap<>();
            for (String key : doc.keySet()) {
                if ("_id".equals(key)) continue;
                Object val = doc.get(key);
                if (val instanceof Date) {
                    map.put(key, iso.format((Date) val));
                } else {
                    map.put(key, val);
                }
            }
            result.add(map);
        }
        return result;
    }

    public void close() {
        mongoClient.close();
    }
}
