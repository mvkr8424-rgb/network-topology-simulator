// =============================================
// topologies.js
// Defines node positions, edges, stats, and
// descriptions for all 4 network topologies.
// =============================================

const TOPOLOGIES = {

  // ── BUS TOPOLOGY ──────────────────────────
  Bus: {
    desc: "All nodes share a single communication cable called the 'bus'. " +
          "Data is broadcast to all nodes but only the intended recipient reads it. " +
          "Simple and cheap, but one cable failure breaks the whole network.",
    nodes: [
      { id: 0, x: 90,  y: 150, label: "A" },
      { id: 1, x: 215, y: 150, label: "B" },
      { id: 2, x: 340, y: 150, label: "C" },
      { id: 3, x: 465, y: 150, label: "D" },
      { id: 4, x: 590, y: 150, label: "E" },
    ],
    bus: { y: 150 },   // horizontal backbone Y position
    edges: [],         // edges drawn dynamically for bus
    stats: {
      cost:         "Low",
      fault:        "Poor",
      speed:        "Slow",
      scalability:  "Limited"
    }
  },

  // ── STAR TOPOLOGY ─────────────────────────
  Star: {
    desc: "All nodes connect to a central hub or switch. " +
          "If one node fails, others are not affected. " +
          "But if the central hub fails, the entire network goes down.",
    nodes: [
      { id: 0, x: 340, y: 150, label: "Hub", isHub: true },
      { id: 1, x: 180, y: 65,  label: "A" },
      { id: 2, x: 500, y: 65,  label: "B" },
      { id: 3, x: 180, y: 235, label: "C" },
      { id: 4, x: 500, y: 235, label: "D" },
      { id: 5, x: 80,  y: 150, label: "E" },
      { id: 6, x: 600, y: 150, label: "F" },
    ],
    edges: [
      [0,1],[0,2],[0,3],[0,4],[0,5],[0,6]
    ],
    stats: {
      cost:         "Medium",
      fault:        "Good",
      speed:        "Fast",
      scalability:  "Easy"
    }
  },

  // ── RING TOPOLOGY ─────────────────────────
  Ring: {
    desc: "Each node connects to exactly two neighbors, forming a closed loop. " +
          "Data travels in one direction around the ring until it reaches the destination. " +
          "A single node failure can disrupt the whole network.",
    nodes: (function () {
      const count = 6, cx = 340, cy = 150, radius = 110;
      return Array.from({ length: count }, (_, i) => ({
        id:    i,
        label: String.fromCharCode(65 + i),  // A, B, C, D, E, F
        x:     Math.round(cx + radius * Math.cos((2 * Math.PI * i / count) - Math.PI / 2)),
        y:     Math.round(cy + radius * Math.sin((2 * Math.PI * i / count) - Math.PI / 2)),
      }));
    })(),
    edges: [ [0,1],[1,2],[2,3],[3,4],[4,5],[5,0] ],
    stats: {
      cost:         "Medium",
      fault:        "Poor",
      speed:        "Medium",
      scalability:  "Hard"
    }
  },

  // ── MESH TOPOLOGY ─────────────────────────
  Mesh: {
    desc: "Every node connects directly to every other node. " +
          "Provides maximum fault tolerance — if one path fails, data re-routes automatically. " +
          "Very expensive to cable, used in critical networks.",
    nodes: [
      { id: 0, x: 170, y: 80,  label: "A" },
      { id: 1, x: 510, y: 80,  label: "B" },
      { id: 2, x: 510, y: 220, label: "C" },
      { id: 3, x: 170, y: 220, label: "D" },
      { id: 4, x: 340, y: 150, label: "E" },
    ],
    // Every pair connected
    edges: [ [0,1],[0,2],[0,3],[0,4],[1,2],[1,3],[1,4],[2,3],[2,4],[3,4] ],
    stats: {
      cost:         "High",
      fault:        "Excellent",
      speed:        "Fast",
      scalability:  "Complex"
    }
  }
};
