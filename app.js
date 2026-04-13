// =============================================
// app.js
// Main application controller.
// Wires together UI events, topology switching,
// node failure toggling, and packet sending.
// =============================================

// ── Application State ──────────────────────
let currentTopo  = "Bus";   // active topology name
let failedNodeId = -1;       // id of failed node (-1 = none)

// ─────────────────────────────────────────────
// RENDER HELPERS
// ─────────────────────────────────────────────

/** Update the 4 stats cards below the canvas */
function renderInfoCards(topoName) {
  const t      = TOPOLOGIES[topoName];
  const grid   = document.getElementById("info-grid");
  const labels = {
    cost:        "Cost",
    fault:       "Fault Tolerance",
    speed:       "Speed",
    scalability: "Scalability"
  };

  grid.innerHTML = Object.entries(t.stats)
    .map(([key, val]) =>
      `<div class="info-card">
         <div class="label">${labels[key] || key}</div>
         <div class="val">${val}</div>
       </div>`
    )
    .join("");
}

/** Update the topology description paragraph */
function renderDescription(topoName) {
  document.getElementById("topo-desc").textContent = TOPOLOGIES[topoName].desc;
}

/** Update the failure status badge */
function renderFailBadge() {
  const badge = document.getElementById("fail-badge");
  if (failedNodeId >= 0) {
    const n = TOPOLOGIES[currentTopo].nodes[failedNodeId];
    badge.innerHTML = `<span class="badge badge-fail">&#9888; Node ${n.label} failed</span>`;
  } else {
    badge.innerHTML = `<span class="badge badge-ok">&#10003; All nodes active</span>`;
  }
}

// ─────────────────────────────────────────────
// TOPOLOGY SWITCH
// ─────────────────────────────────────────────

/**
 * Switch to a new topology.
 * Resets the failed node and re-renders everything.
 */
function switchTopology(name) {
  currentTopo  = name;
  failedNodeId = -1;

  // Update active tab styling
  document.querySelectorAll(".tab").forEach(tab => {
    tab.classList.toggle("active", tab.dataset.topo === name);
  });

  // Render
  drawTopology(name, failedNodeId);
  renderInfoCards(name);
  renderDescription(name);
  renderFailBadge();
  document.getElementById("fail-info").textContent = "";
}

// ─────────────────────────────────────────────
// SEND PACKET
// ─────────────────────────────────────────────

/**
 * Pick two random active nodes and animate a packet between them.
 * Reports the path or failure in #fail-info.
 */
function sendPacket() {
  const topo   = TOPOLOGIES[currentTopo];
  const active = topo.nodes.filter(n => n.id !== failedNodeId);

  if (active.length < 2) {
    document.getElementById("fail-info").textContent =
      "Not enough active nodes to send a packet.";
    return;
  }

  // Pick random source
  const src = active[Math.floor(Math.random() * active.length)];

  // Pick random destination (different from source)
  let dst;
  do {
    dst = active[Math.floor(Math.random() * active.length)];
  } while (dst.id === src.id);

  // Get waypoints
  const waypoints = getWaypoints(currentTopo, topo, src.id, dst.id, failedNodeId);

  if (waypoints) {
    document.getElementById("fail-info").textContent =
      `Packet: Node ${src.label}  →  Node ${dst.label}`;
    const canvas = document.getElementById("canvas");
    animatePacket(canvas, waypoints, () => {
      // Animation done callback (could show delivery confirmation)
    });
  } else {
    document.getElementById("fail-info").textContent =
      `No path found: ${src.label} → ${dst.label}  (network disrupted by node failure)`;
  }
}

// ─────────────────────────────────────────────
// TOGGLE NODE FAILURE
// ─────────────────────────────────────────────

/**
 * Randomly fail an active non-hub node,
 * or restore all nodes if one is already failed.
 */
function toggleFailure() {
  const topo = TOPOLOGIES[currentTopo];

  if (failedNodeId >= 0) {
    // Restore
    failedNodeId = -1;
    document.getElementById("fail-info").textContent = "Node restored. Network is healthy.";
  } else {
    // Fail a random non-hub node
    const eligible = topo.nodes.filter(n => !n.isHub);
    const pick     = eligible[Math.floor(Math.random() * eligible.length)];
    failedNodeId   = pick.id;
    document.getElementById("fail-info").textContent =
      `Node ${pick.label} has failed! Observe how the topology responds.`;
  }

  drawTopology(currentTopo, failedNodeId);
  renderFailBadge();
}

// ─────────────────────────────────────────────
// EVENT LISTENERS
// ─────────────────────────────────────────────

// Tab buttons
document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => switchTopology(tab.dataset.topo));
});

// Send Packet button
document.getElementById("send-btn").addEventListener("click", sendPacket);

// Toggle Failure button
document.getElementById("fail-btn").addEventListener("click", toggleFailure);

// ─────────────────────────────────────────────
// INITIALISE
// ─────────────────────────────────────────────
switchTopology("Bus");
