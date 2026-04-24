import com.google.gson.*;
import java.net.URI;
import java.net.http.*;
import java.util.*;
import java.util.stream.*;

public class Main {

    static final String REG_NO = "RA2311003010968";
    static final String BASE_URL = "https://devapigw.vidalhealthtpa.com/srm-quiz-task";

    public static void main(String[] args) throws Exception {
        HttpClient client = HttpClient.newHttpClient();
        Gson gson = new Gson();

        Set<String> seen = new HashSet<>();
        Map<String, Integer> scores = new HashMap<>();

        for (int poll = 0; poll <= 9; poll++) {
            System.out.println("Polling " + poll + "...");

            String url = BASE_URL + "/quiz/messages?regNo=" + REG_NO + "&poll=" + poll;

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .GET()
                    .build();

            HttpResponse<String> response = client.send(request,
                    HttpResponse.BodyHandlers.ofString());

            System.out.println("Response: " + response.body());

            JsonObject json = gson.fromJson(response.body(), JsonObject.class);
            JsonArray events = json.getAsJsonArray("events");

            for (JsonElement el : events) {
                JsonObject event = el.getAsJsonObject();
                String roundId     = event.get("roundId").getAsString();
                String participant = event.get("participant").getAsString();
                int score          = event.get("score").getAsInt();

                String key = roundId + "_" + participant;

                if (seen.contains(key)) {
                    System.out.println("  Duplicate skipped: " + key);
                    continue;
                }

                seen.add(key);
                scores.merge(participant, score, Integer::sum);
                System.out.println("  Added: " + participant + " +" + score);
            }

            if (poll < 9) {
                System.out.println("Waiting 5 seconds...\n");
                Thread.sleep(5000);
            }
        }

        List<Map<String, Object>> leaderboard = scores.entrySet()
                .stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .map(e -> {
                    Map<String, Object> entry = new LinkedHashMap<>();
                    entry.put("participant", e.getKey());
                    entry.put("totalScore", e.getValue());
                    return entry;
                })
                .collect(Collectors.toList());

        System.out.println("\n=== LEADERBOARD ===");
        leaderboard.forEach(e ->
            System.out.println(e.get("participant") + " : " + e.get("totalScore")));

        int totalScore = scores.values().stream().mapToInt(Integer::intValue).sum();
        System.out.println("Total Score: " + totalScore);

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("regNo", REG_NO);
        payload.put("leaderboard", leaderboard);

        String body = gson.toJson(payload);
        System.out.println("\nSubmitting: " + body);

        HttpRequest submitRequest = HttpRequest.newBuilder()
                .uri(URI.create(BASE_URL + "/quiz/submit"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();

        HttpResponse<String> submitResponse = client.send(submitRequest,
                HttpResponse.BodyHandlers.ofString());

        System.out.println("\n=== SUBMIT RESPONSE ===");
        System.out.println(submitResponse.body());
    }
}
