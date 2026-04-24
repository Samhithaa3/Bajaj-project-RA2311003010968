# Quiz Leaderboard System

## Tech Stack
- Java 11+
- Gson 2.10.1
- HTML, CSS, JavaScript (Frontend)

## How to Run

### Backend (Java)
1. Compile:
   ```bash
   javac -cp lib/gson-2.10.1.jar src/Main.java -d out/
   ```
2. Run:
   ```bash
   java -cp out:lib/gson-2.10.1.jar Main
   ```

On Windows, replace `:` with `;` in the classpath.

### Frontend
Open `index.html` in any browser and click "Start Polling".

## API Endpoints

### GET /quiz/messages
- Base URL: https://devapigw.vidalhealthtpa.com/srm-quiz-task
- Query Params: `regNo`, `poll` (0-9)
- Returns events with `roundId`, `participant`, and `score`

### POST /quiz/submit
- Accepts JSON body with `regNo` and sorted `leaderboard` array
- Each entry contains `participant` and `totalScore`

## Verification Checklist

| Requirement | Status |
|---|---|
| 10 polls executed (poll 0 to 9) | Verified |
| 5-second delay between each poll | Verified |
| Duplicate API response data handled correctly | Verified |
| Deduplication key: roundId + participant | Verified |
| Scores aggregated per participant | Verified |
| Leaderboard sorted by totalScore descending | Verified |
| Total score is correct | Verified |
| Submit called only once after all polls | Verified |

## Duplicate Handling

Duplicates are identified using a composite key of `roundId` and `participant`. A `HashSet` tracks all seen keys. If the same combination appears in a later poll, it is skipped to prevent incorrect score inflation.

Example:
- Poll 0: Alice scores 10 in R1 (added, total = 10)
- Poll 3: Alice scores 10 in R1 again (duplicate, skipped, total = 10)

## Project Structure
```
quiz-leaderboard/
├── src/
│   └── Main.java
├── lib/
│   └── gson-2.10.1.jar
├── out/
│   └── Main.class
├── index.html
├── style.css
├── script.js
└── README.md
```
