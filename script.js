class GolfTracker {
  constructor() {
    this.holes = Array.from({ length: 18 }, (_, i) => ({
      number: i + 1,
      type: "unassigned",
      score: 0, // relative to par
    }));

    this.par = [4, 4, 3, 4, 5, 4, 3, 4, 4, 4, 4, 3, 5, 4, 4, 3, 4, 4]; // Standard par
    this.currentView = "setup";

    this.init();
    this.loadConfiguration();
  }

  init() {
    this.renderSetupView();
    this.bindEvents();
  }

  bindEvents() {
    // Setup view events
    document
      .getElementById("reset-config")
      .addEventListener("click", () => this.resetConfiguration());
    document
      .getElementById("save-config")
      .addEventListener("click", () => this.saveConfiguration());
    document
      .getElementById("start-round")
      .addEventListener("click", () => this.startRound());

    // Round view events
    document
      .getElementById("back-to-setup")
      .addEventListener("click", () => this.showSetupView());
    document
      .getElementById("reset-round")
      .addEventListener("click", () => this.resetRound());
    document
      .getElementById("finish-round")
      .addEventListener("click", () => this.finishRound());

    // Summary view events
    document
      .getElementById("back-to-round")
      .addEventListener("click", () => this.showRoundView());
    document
      .getElementById("new-round")
      .addEventListener("click", () => this.startNewRound());
  }

  renderSetupView() {
    const grid = document.getElementById("holes-grid");
    grid.innerHTML = "";

    this.holes.forEach((hole) => {
      const card = document.createElement("div");
      card.className = `hole-card ${hole.type}`;
      card.innerHTML = `
                <div class="hole-number">${hole.number}</div>
                <div class="hole-type">${this.getTypeLabel(hole.type)}</div>
            `;

      card.addEventListener("click", () => this.cycleHoleType(hole.number - 1));
      grid.appendChild(card);
    });

    this.updateStats();
  }

  cycleHoleType(index) {
    const types = ["unassigned", "gir", "ud", "bhole"];
    const currentType = this.holes[index].type;
    let nextType = null;

    // Find the next available type
    for (let i = 1; i <= types.length; i++) {
      const currentIndex = types.indexOf(currentType);
      const candidateIndex = (currentIndex + i) % types.length;
      const candidateType = types[candidateIndex];

      // Always allow unassigned, or check if we haven't hit the limit
      if (
        candidateType === "unassigned" ||
        this.getTypeCount(candidateType) < 6
      ) {
        nextType = candidateType;
        break;
      }
    }

    if (nextType) {
      this.holes[index].type = nextType;
      this.renderSetupView();
    }
  }

  getTypeCount(type) {
    return this.holes.filter((hole) => hole.type === type).length;
  }

  getTypeLabel(type) {
    const labels = {
      unassigned: "Tap",
      gir: "GiR",
      ud: "U&D",
      bhole: "B-Hole",
    };
    return labels[type];
  }

  updateStats() {
    document.getElementById("gir-count").textContent = this.getTypeCount("gir");
    document.getElementById("ud-count").textContent = this.getTypeCount("ud");
    document.getElementById("bhole-count").textContent =
      this.getTypeCount("bhole");
  }

  saveConfiguration() {
    localStorage.setItem("golfTrackerConfig", JSON.stringify(this.holes));

    // Show feedback
    const btn = document.getElementById("save-config");
    const originalText = btn.textContent;
    btn.textContent = "Saved!";
    setTimeout(() => {
      btn.textContent = originalText;
    }, 1000);
  }

  loadConfiguration() {
    const saved = localStorage.getItem("golfTrackerConfig");
    if (saved) {
      const config = JSON.parse(saved);
      config.forEach((hole, index) => {
        if (this.holes[index]) {
          this.holes[index].type = hole.type;
        }
      });
      this.renderSetupView();
    }
  }

  startRound() {
    // Reset all scores
    this.holes.forEach((hole) => (hole.score = 0));
    this.showRoundView();
  }

  showSetupView() {
    document.getElementById("setup-view").classList.add("active");
    document.getElementById("round-view").classList.remove("active");
    this.currentView = "setup";
  }

  showRoundView() {
    document.getElementById("setup-view").classList.remove("active");
    document.getElementById("round-view").classList.add("active");
    document.getElementById("summary-view").classList.remove("active");
    this.currentView = "round";
    this.renderRoundView();
  }

  showSummaryView() {
    document.getElementById("setup-view").classList.remove("active");
    document.getElementById("round-view").classList.remove("active");
    document.getElementById("summary-view").classList.add("active");
    this.currentView = "summary";
    this.renderSummaryView();
  }

  renderRoundView() {
    const container = document.getElementById("round-holes");
    container.innerHTML = "";

    // Group holes by type
    const sections = [
      { type: "gir", title: "Greens in Regulation (GiR)" },
      { type: "ud", title: "Up & Down (U&D)" },
      { type: "bhole", title: "Birthday Holes (B-Hole)" },
      { type: "unassigned", title: "Unassigned" },
    ];

    sections.forEach((section) => {
      const sectionHoles = this.holes.filter(
        (hole) => hole.type === section.type
      );

      if (sectionHoles.length > 0) {
        // Create section header
        const sectionHeader = document.createElement("div");
        sectionHeader.className = "section-header";
        sectionHeader.innerHTML = `<h3>${section.title}</h3>`;
        container.appendChild(sectionHeader);

        // Add holes in this section
        sectionHoles.forEach((hole) => {
          const holeIndex = hole.number - 1; // Convert to 0-based index
          const holeElement = document.createElement("div");
          holeElement.className = "round-hole";

          holeElement.innerHTML = `
                        <div class="round-hole-info">
                            <div class="round-hole-number">Hole ${
                              hole.number
                            }</div>
                            <div class="round-hole-par">Par ${
                              this.par[holeIndex]
                            }</div>
                        </div>
                        <div class="round-hole-controls">
                            <button class="score-btn" data-hole="${holeIndex}" data-action="minus">−</button>
                            <div class="score-display ${this.getScoreClass(
                              hole.score
                            )}">${this.getScoreDisplay(hole.score)}</div>
                            <button class="score-btn" data-hole="${holeIndex}" data-action="plus">+</button>
                        </div>
                    `;

          container.appendChild(holeElement);
        });
      }
    });

    // Bind score button events (only once)
    this.bindScoreEvents(container);
    this.updateTotalScore();
  }

  getScoreClass(score) {
    if (score < 0) return "under-par";
    if (score > 0) return "over-par";
    return "";
  }

  getScoreDisplay(score) {
    if (score === 0) return "E";
    if (score > 0) return `+${score}`;
    return score.toString();
  }

  updateTotalScore() {
    const total = this.holes.reduce((sum, hole) => sum + hole.score, 0);
    document.getElementById("total-score").textContent =
      this.getScoreDisplay(total);
  }

  resetConfiguration() {
    if (confirm("Reset all holes to unassigned?")) {
      this.holes.forEach((hole) => {
        hole.type = "unassigned";
      });
      this.renderSetupView();
    }
  }

  bindScoreEvents(container) {
    container.addEventListener("click", (e) => {
      if (e.target.classList.contains("score-btn")) {
        const holeIndex = parseInt(e.target.dataset.hole);
        const action = e.target.dataset.action;

        if (action === "plus") {
          this.holes[holeIndex].score++;
        } else if (action === "minus") {
          this.holes[holeIndex].score--;
        }

        this.updateScoreDisplay(holeIndex);
        this.updateTotalScore();
      }
    });
  }

  updateScoreDisplay(holeIndex) {
    const hole = this.holes[holeIndex];
    const scoreDisplay = document
      .querySelector(`[data-hole="${holeIndex}"]`)
      .parentElement.querySelector(".score-display");

    if (scoreDisplay) {
      scoreDisplay.className = `score-display ${this.getScoreClass(
        hole.score
      )}`;
      scoreDisplay.textContent = this.getScoreDisplay(hole.score);
    }
  }

  resetRound() {
    if (confirm("Reset all scores for this round?")) {
      this.holes.forEach((hole) => (hole.score = 0));
      this.renderRoundView();
    }
  }

  finishRound() {
    this.showSummaryView();
  }

  startNewRound() {
    this.startRound();
  }

  renderSummaryView() {
    // Update total score
    const totalScore = this.holes.reduce((sum, hole) => sum + hole.score, 0);
    const totalScoreElement = document.getElementById("summary-total-score");
    totalScoreElement.textContent = this.getScoreDisplay(totalScore);
    totalScoreElement.className = `total-score-number ${this.getScoreClass(
      totalScore
    )}`;

    // Render section scores
    this.renderSectionScores();

    // Render score breakdown
    this.renderScoreBreakdown();
  }

  renderSectionScores() {
    const container = document.getElementById("section-scores");
    container.innerHTML = "";

    const sections = [
      { type: "gir", title: "Greens in Regulation" },
      { type: "ud", title: "Up & Down" },
      { type: "bhole", title: "Birthday Holes" },
      { type: "unassigned", title: "Unassigned" },
    ];

    sections.forEach((section) => {
      const sectionHoles = this.holes.filter(
        (hole) => hole.type === section.type
      );

      if (sectionHoles.length > 0) {
        const sectionTotal = sectionHoles.reduce(
          (sum, hole) => sum + hole.score,
          0
        );

        const holeNumbers = sectionHoles
          .map((hole) => hole.number)
          .sort((a, b) => a - b)
          .join(", ");

        const sectionElement = document.createElement("div");
        sectionElement.className = "section-score";
        sectionElement.innerHTML = `
          <div class="section-info">
            <div class="section-name">${section.title}</div>
            <div class="section-holes">Holes: ${holeNumbers}</div>
          </div>
          <div class="section-total ${this.getScoreClass(
            sectionTotal
          )}">${this.getScoreDisplay(sectionTotal)}</div>
        `;

        container.appendChild(sectionElement);
      }
    });
  }

  renderScoreBreakdown() {
    const container = document.getElementById("breakdown-stats");
    container.innerHTML = "";

    // Count different score types
    const underPar = this.holes.filter((hole) => hole.score < 0).length;
    const even = this.holes.filter((hole) => hole.score === 0).length;
    const bogeys = this.holes.filter((hole) => hole.score === 1).length;
    const doubleOrWorse = this.holes.filter((hole) => hole.score >= 2).length;

    const stats = [
      { label: "Under Par", count: underPar },
      { label: "Even", count: even },
      { label: "Bogeys", count: bogeys },
      { label: "Double+", count: doubleOrWorse },
    ];

    stats.forEach((stat) => {
      const statElement = document.createElement("div");
      statElement.className = "breakdown-stat";
      statElement.innerHTML = `
        <div class="breakdown-number">${stat.count}</div>
        <div class="breakdown-label">${stat.label}</div>
      `;

      container.appendChild(statElement);
    });
  }
}

// Initialize the app
document.addEventListener("DOMContentLoaded", () => {
  new GolfTracker();
});
