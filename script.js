const REG_NO = "RA2311003010968";
const BASE_URL = "https://devapigw.vidalhealthtpa.com/srm-quiz-task";

const AVATARS = { George: "👨‍💻", Hannah: "👩‍🔬", Ivan: "🧑‍🚀" };
const COLORS = {
  George: ["#C4B5FD", "#8B5CF6"],
  Hannah: ["#FDA4AF", "#F43F5E"],
  Ivan: ["#93C5FD", "#3B82F6"],
};

let seen = new Set();
let scores = {};
let pollCount = 0;
let totalEvents = 0;
let dupeCount = 0;

const startBtn = document.getElementById("startBtn");
const progressSection = document.getElementById("progressSection");
const leaderboardSection = document.getElementById("leaderboardSection");
const progressFill = document.getElementById("progressFill");
const progressText = document.getElementById("progressText");
const pollLog = document.getElementById("pollLog");
const statPolls = document.getElementById("statPolls");
const statEvents = document.getElementById("statEvents");
const statDupes = document.getElementById("statDupes");

startBtn.addEventListener("click", startPolling);

async function startPolling() {
  startBtn.disabled = true;
  startBtn.textContent = "Polling in progress...";
  progressSection.classList.add("active");

  seen.clear();
  scores = {};
  pollCount = 0;
  totalEvents = 0;
  dupeCount = 0;
  pollLog.innerHTML = "";

  for (let poll = 0; poll <= 9; poll++) {
    pollCount = poll + 1;
    addLogEntry("Poll " + poll + " started...", "poll-start");
    updateProgress(poll);

    try {
      const url = BASE_URL + "/quiz/messages?regNo=" + REG_NO + "&poll=" + poll;
      const resp = await fetch(url);
      const data = await resp.json();
      const events = data.events || [];

      for (const event of events) {
        const roundId = event.roundId;
        const participant = event.participant;
        const score = event.score;
        const key = roundId + "_" + participant;
        totalEvents++;

        if (seen.has(key)) {
          dupeCount++;
          addLogEntry("Duplicate skipped: " + participant + " (" + roundId + ")", "duplicate");
          continue;
        }

        seen.add(key);
        scores[participant] = (scores[participant] || 0) + score;
        addLogEntry(participant + " +" + score + " pts (" + roundId + ")", "added");
      }
    } catch (err) {
      addLogEntry("Error on poll " + poll + ": " + err.message, "duplicate");
    }

    updateStats();

    if (poll < 9) {
      addLogEntry("Waiting 5 seconds...", "poll-start");
      await sleep(5000);
    }
  }

  updateProgress(10);

  addLogEntry("Submitting leaderboard...", "poll-start");
  const leaderboard = Object.entries(scores)
    .sort(function(a, b) { return b[1] - a[1]; })
    .map(function(entry) { return { participant: entry[0], totalScore: entry[1] }; });

  try {
    const resp = await fetch(BASE_URL + "/quiz/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ regNo: REG_NO, leaderboard: leaderboard }),
    });
    const result = await resp.json();
    addLogEntry("Submitted! Attempt #" + result.attemptCount, "added");
  } catch (err) {
    addLogEntry("Submit error: " + err.message, "duplicate");
  }

  startBtn.textContent = "Complete! Run Again?";
  startBtn.disabled = false;

  showLeaderboard(leaderboard);
  launchConfetti();
}

function updateProgress(poll) {
  var pct = Math.min((poll / 10) * 100, 100);
  progressFill.style.width = pct + "%";
  if (poll >= 10) {
    progressText.textContent = "All polls complete!";
  } else {
    progressText.textContent = "Poll " + (poll + 1) + " of 10";
  }
}

function updateStats() {
  statPolls.textContent = pollCount;
  statEvents.textContent = totalEvents;
  statDupes.textContent = dupeCount;
}

function addLogEntry(text, type) {
  var div = document.createElement("div");
  div.className = "log-entry " + type;
  var span = document.createElement("span");
  span.className = "log-text";
  span.textContent = text;
  div.appendChild(span);
  pollLog.prepend(div);
  pollLog.scrollTop = 0;
}

function showLeaderboard(leaderboard) {
  leaderboardSection.classList.add("active");

  var podiumOrder = [1, 0, 2];
  var podiumContainer = document.getElementById("podium");
  podiumContainer.innerHTML = "";

  podiumOrder.forEach(function(idx) {
    var entry = leaderboard[idx];
    if (!entry) return;
    var rank = idx + 1;
    var avatar = AVATARS[entry.participant] || "👤";
    var item = document.createElement("div");
    item.className = "podium-item";

    var avatarDiv = document.createElement("div");
    avatarDiv.className = "podium-avatar";
    avatarDiv.textContent = avatar;

    var nameDiv = document.createElement("div");
    nameDiv.className = "podium-name";
    nameDiv.textContent = entry.participant;

    var scoreDiv = document.createElement("div");
    scoreDiv.className = "podium-score";
    scoreDiv.textContent = entry.totalScore + " pts";

    var rankDiv = document.createElement("div");
    rankDiv.className = "podium-rank rank-" + rank;
    rankDiv.textContent = "#" + rank;

    var barDiv = document.createElement("div");
    barDiv.className = "podium-bar";

    item.appendChild(avatarDiv);
    item.appendChild(nameDiv);
    item.appendChild(scoreDiv);
    item.appendChild(rankDiv);
    item.appendChild(barDiv);
    podiumContainer.appendChild(item);
  });

  var tbody = document.getElementById("leaderboardBody");
  tbody.innerHTML = "";

  var maxScore = leaderboard[0] ? leaderboard[0].totalScore : 1;

  leaderboard.forEach(function(entry, i) {
    var rank = i + 1;
    var avatar = AVATARS[entry.participant] || "👤";
    var colors = COLORS[entry.participant] || ["#D8B4FE", "#8B5CF6"];
    var rankClass = rank === 1 ? "gold" : rank === 2 ? "silver" : "bronze";
    var pct = (entry.totalScore / maxScore) * 100;

    var tr = document.createElement("tr");

    var tdRank = document.createElement("td");
    var rankBadge = document.createElement("div");
    rankBadge.className = "rank-badge " + rankClass;
    rankBadge.textContent = rank;
    tdRank.appendChild(rankBadge);

    var tdName = document.createElement("td");
    var infoDiv = document.createElement("div");
    infoDiv.className = "participant-info";
    var avatarSm = document.createElement("div");
    avatarSm.className = "participant-avatar-sm";
    avatarSm.style.background = "linear-gradient(135deg, " + colors[0] + ", " + colors[1] + ")";
    avatarSm.textContent = avatar;
    var nameSpan = document.createElement("span");
    nameSpan.textContent = entry.participant;
    infoDiv.appendChild(avatarSm);
    infoDiv.appendChild(nameSpan);
    tdName.appendChild(infoDiv);

    var tdScore = document.createElement("td");
    var barContainer = document.createElement("div");
    barContainer.className = "score-bar-container";
    var barBg = document.createElement("div");
    barBg.className = "score-bar-bg";
    var barValue = document.createElement("div");
    barValue.className = "score-bar-value";
    barValue.style.width = "0%";
    barValue.style.background = "linear-gradient(90deg, " + colors[0] + ", " + colors[1] + ")";
    barBg.appendChild(barValue);
    var scoreSpan = document.createElement("span");
    scoreSpan.className = "score-num";
    scoreSpan.textContent = entry.totalScore;
    barContainer.appendChild(barBg);
    barContainer.appendChild(scoreSpan);
    tdScore.appendChild(barContainer);

    tr.appendChild(tdRank);
    tr.appendChild(tdName);
    tr.appendChild(tdScore);
    tbody.appendChild(tr);

    setTimeout(function() {
      barValue.style.width = pct + "%";
    }, 200 + i * 200);
  });

  setTimeout(function() {
    leaderboardSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 400);
}

function sleep(ms) {
  return new Promise(function(resolve) { setTimeout(resolve, ms); });
}

function launchConfetti() {
  var canvas = document.getElementById("confetti");
  var ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  var pieces = [];
  var colors = ["#FFB6C1", "#D8B4FE", "#93C5FD", "#A7F3D0", "#FDE68A", "#FDA4AF", "#C4B5FD", "#FECACA"];

  for (var i = 0; i < 150; i++) {
    pieces.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      w: Math.random() * 10 + 5,
      h: Math.random() * 6 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      vy: Math.random() * 3 + 2,
      vx: Math.random() * 2 - 1,
      rot: Math.random() * 360,
      rotSpeed: Math.random() * 6 - 3,
      opacity: 1,
    });
  }

  var frame = 0;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    frame++;

    for (var j = 0; j < pieces.length; j++) {
      var p = pieces[j];
      p.y += p.vy;
      p.x += p.vx;
      p.rot += p.rotSpeed;
      if (frame > 120) p.opacity -= 0.01;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.globalAlpha = Math.max(p.opacity, 0);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    if (frame < 250) requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  draw();
}

window.addEventListener("resize", function() {
  var c = document.getElementById("confetti");
  c.width = window.innerWidth;
  c.height = window.innerHeight;
});
