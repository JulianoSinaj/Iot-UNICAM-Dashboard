package it.unicam.iot;

import com.google.gson.Gson;
import com.mongodb.ConnectionString;
import com.mongodb.MongoClientSettings;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.MongoDatabase;
import it.unicam.iot.models.Building;
import it.unicam.iot.models.Device;
import it.unicam.iot.models.Floor;
import it.unicam.iot.models.Room;
import it.unicam.iot.models.University;
import org.bson.Document;

import java.util.Arrays;
import java.util.List;

/**
 * Simple singleton wrapper around the MongoDB Java driver.
 * By default it connects to a local MongoDB instance on the standard port.
 */
public final class MongoDBClient {

    private static final String DEFAULT_CONNECTION_STRING = "mongodb://localhost:27017";
    private static final String DEFAULT_DATABASE_NAME = "iot_unicam_dashboard";
    private static final String UNIVERSITIES_COLLECTION = "universities";

    private static MongoDBClient instance;
    private final MongoClient mongoClient;

    private MongoDBClient(String connectionString) {
        ConnectionString cs = new ConnectionString(connectionString);
        MongoClientSettings settings = MongoClientSettings.builder()
                .applyConnectionString(cs)
                .build();
        this.mongoClient = MongoClients.create(settings);
    }

    /**
     * Returns the singleton instance using the default connection string.
     */
    public static synchronized MongoDBClient getInstance() {
        if (instance == null) {
            instance = new MongoDBClient(DEFAULT_CONNECTION_STRING);
        }
        return instance;
    }

    /**
     * Returns the underlying MongoClient.
     */
    public MongoClient getMongoClient() {
        return mongoClient;
    }

    /**
     * Convenience method to get a database by name.
     */
    public MongoDatabase getDatabase(String databaseName) {
        return mongoClient.getDatabase(databaseName);
    }

    /**
     * Convenience method to get the default application database.
     */
    public MongoDatabase getDefaultDatabase() {
        return getDatabase(DEFAULT_DATABASE_NAME);
    }

    /**
     * Creates a room with real sensor device IDs (device_id from broker).
     */
    private Room createRoomWithDeviceIds(String roomName, List<String> deviceIds) {
        List<Device> devices = new java.util.ArrayList<>();
        for (String id : deviceIds) {
            devices.add(new Device(id, "Sensor", "/sensors/" + id + "/data"));
        }
        return new Room(roomName, devices);
    }

    /**
     * Builds the full University of Camerino (UNICAM) hierarchy.
     * - Polo A Informatica: Piano 1 (LA1, AA1, TeamLab), Piano 2 (Stanza Culmone, Sala Riunioni, Stanza Docente, AB1, AB2)
     * - Polo B Informatica: Piano 1 (B1, LB1)
     */
    public University createSampleUniversity() {
        // Polo A Informatica - Piano 1 (real sensor IDs)
        Room la1 = createRoomWithDeviceIds("LA1", Arrays.asList("LA1-01", "LA1-02"));
        Room aa1 = createRoomWithDeviceIds("AA1", Arrays.asList("AA1-01", "AA1-02"));
        Room teamLab = createRoomWithDeviceIds("TeamLab", Arrays.asList("TeamLab-01", "TeamLab-02"));
        Floor poloAPiano1 = new Floor(1, "https://example.com/maps/polo-a-piano1.png", Arrays.asList(la1, aa1, teamLab));

        // Polo A Informatica - Piano 2 (real offices and meeting rooms)
        Room stanzaCulmone = createRoomWithDeviceIds("Stanza Culmone", Arrays.asList("StanzaCulmone"));
        Room salaRiunioni = createRoomWithDeviceIds("Sala Riunioni", Arrays.asList("SalaRiunioni"));
        Room stanzaDocente = createRoomWithDeviceIds("Stanza Docente", Arrays.asList("StanzaDocente"));
        Room ab1 = createRoomWithDeviceIds("AB1", Arrays.asList("AB1-01"));
        Room ab2 = createRoomWithDeviceIds("AB2", Arrays.asList("AB2-01", "AB2-02"));
        Floor poloAPiano2 = new Floor(2, "https://example.com/maps/polo-a-piano2.png", Arrays.asList(stanzaCulmone, salaRiunioni, stanzaDocente, ab1, ab2));

        Building poloA = new Building("Polo A Informatica", Arrays.asList(poloAPiano1, poloAPiano2));

        // Polo B Informatica - Piano 1 (real classrooms)
        Room b1 = createRoomWithDeviceIds("B1", Arrays.asList("B1-01", "B1-03"));
        Room lb1 = createRoomWithDeviceIds("LB1", Arrays.asList("LB1-01"));
        Floor poloBPiano1 = new Floor(1, "/assets/images/polo-b/polo-b.png", Arrays.asList(b1, lb1));

        Building poloB = new Building("Polo B Informatica", Arrays.asList(poloBPiano1));

        return new University("University of Camerino (UNICAM)", Arrays.asList(poloA, poloB));
    }

    /**
     * Inserts (or replaces) the sample University hierarchy into MongoDB.
     *
     * @return the University instance that was inserted
     */
    public University insertSampleUniversity() {
        University university = createSampleUniversity();

        Gson gson = new Gson();
        String json = gson.toJson(university);

        MongoDatabase database = getDefaultDatabase();
        MongoCollection<Document> collection = database.getCollection(UNIVERSITIES_COLLECTION);

        collection.deleteMany(new Document());
        Document document = Document.parse(json);
        collection.insertOne(document);

        return university;
    }

    /**
     * Replaces the current hierarchy with the given University.
     *
     * @return the University that was saved
     */
    public University replaceHierarchy(University university) {
        Gson gson = new Gson();
        String json = gson.toJson(university);

        MongoDatabase database = getDefaultDatabase();
        MongoCollection<Document> collection = database.getCollection(UNIVERSITIES_COLLECTION);

        collection.deleteMany(new Document());
        Document document = Document.parse(json);
        collection.insertOne(document);

        return university;
    }

    /**
     * Clears the hierarchy (removes all universities from the collection).
     */
    public void resetHierarchy() {
        MongoDatabase database = getDefaultDatabase();
        MongoCollection<Document> collection = database.getCollection(UNIVERSITIES_COLLECTION);
        collection.deleteMany(new Document());
    }

    /**
     * Reads the first University from MongoDB and returns it.
     */
    public University findUniversity() {
        MongoDatabase database = getDefaultDatabase();
        MongoCollection<Document> collection = database.getCollection(UNIVERSITIES_COLLECTION);

        Document document = collection.find().first();
        if (document == null) {
            return null;
        }

        Gson gson = new Gson();
        return gson.fromJson(document.toJson(), University.class);
    }

    /**
     * Call this when shutting down the application to free resources.
     */
    public void close() {
        mongoClient.close();
    }
}

