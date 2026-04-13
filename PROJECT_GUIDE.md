# Network Topology Simulator
## Data Communication & Computer Networks — Mini Project
### Step-by-Step Project Guide

---

## 1. Project Overview

This project is a **browser-based Network Topology Simulator** that visualises four fundamental network topologies used in Data Communication & Computer Networks:

| Topology | Description |
|----------|-------------|
| Bus      | All nodes share a single cable (backbone) |
| Star     | All nodes connect through a central Hub/Switch |
| Ring     | Each node connects to exactly two neighbours in a loop |
| Mesh     | Every node connects directly to every other node |

**Key features:**
- Interactive SVG canvas showing each topology
- Animated packet transmission between nodes
- Node failure simulation to observe network resilience
- Comparison stats (Cost, Fault Tolerance, Speed, Scalability)

---

## 2. Project File Structure

```
network_topology/
├── index.html      ← Main web page (structure/UI)
├── style.css       ← All visual styling
├── topologies.js   ← Topology data (nodes, edges, stats)
├── draw.js         ← SVG canvas drawing functions
├── animate.js      ← Packet animation + BFS pathfinding
└── app.js          ← Main controller (events & state)
```

Each file has a **single responsibility** — this makes the code easy to understand and modify.

---

## 3. Concepts Used

### 3.1 Network Topologies
- **Bus**: Single shared medium. Uses broadcast transmission.
- **Star**: Centralized architecture. Hub/Switch manages all traffic.
- **Ring**: Token-passing style; each node is a repeater.
- **Mesh**: Redundant paths. Uses BFS (Breadth-First Search) for routing.

### 3.2 Programming Concepts
- **SVG (Scalable Vector Graphics)**: Used to draw nodes, edges, and the backbone cable in the browser.
- **BFS (Breadth-First Search)**: Graph algorithm used to find the shortest path in Ring, Star, and Mesh topologies.
- **requestAnimationFrame**: Browser API for smooth packet animation at 60 fps.
- **Event-Driven Programming**: All UI interactions (tab clicks, button presses) are handled through event listeners.

---

## 4. Step-by-Step Build Process

### Step 1 — Set Up the Project Folder

Create a folder named `network_topology`. Inside it, create 5 empty files:
```
index.html
style.css
topologies.js
draw.js
animate.js
app.js
```
No frameworks or libraries are needed — this is pure HTML, CSS, and JavaScript.

---

### Step 2 — Define Topology Data (`topologies.js`)

This file is the "database" for our project. For each topology, we define:

**Nodes** — objects with `{ id, x, y, label }`:
```javascript
{ id: 0, x: 90, y: 150, label: "A" }
```
- `id`: unique number used in edge definitions and pathfinding
- `x, y`: pixel position on the 680×300 SVG canvas
- `label`: the letter displayed inside the node circle

**Edges** — pairs of node IDs that are connected:
```javascript
edges: [ [0,1], [0,2], [0,3] ]   // Hub connects to nodes 1, 2, 3
```

**Stats** — four properties compared across topologies:
```javascript
stats: { cost: "Low", fault: "Poor", speed: "Slow", scalability: "Limited" }
```

**Bus topology** is special — it has no edges array. Instead it has a `bus: { y: 150 }` property, which defines the Y-position of the backbone cable. The drawing code handles bus differently from other topologies.

---

### Step 3 — Build the HTML Structure (`index.html`)

The page has these key sections:

```html
<!-- Tab buttons to switch topology -->
<div class="tabs" id="tabs"> ... </div>

<!-- SVG canvas — drawing happens here -->
<svg id="canvas" viewBox="0 0 680 300"></svg>

<!-- Stats cards updated by JS -->
<div class="info-grid" id="info-grid"></div>

<!-- Buttons for interaction -->
<button id="send-btn">Send Packet</button>
<button id="fail-btn">Toggle Node Failure</button>
<input type="range" id="speed-slider" />
```

The four JavaScript files are loaded at the bottom of `<body>` in dependency order:
```html
<script src="topologies.js"></script>   <!-- data first -->
<script src="draw.js"></script>          <!-- drawing second -->
<script src="animate.js"></script>       <!-- animation third -->
<script src="app.js"></script>           <!-- controller last -->
```

---

### Step 4 — Write the Drawing Functions (`draw.js`)

`draw.js` renders all visual elements on the SVG canvas.

**Key function — `svgEl(tag, attrs, parent)`:**
Creates an SVG element in the correct XML namespace:
```javascript
const NS = "http://www.w3.org/2000/svg";
function svgEl(tag, attrs, parent) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (parent) parent.appendChild(el);
  return el;
}
```
Unlike regular HTML elements, SVG elements must be created with `createElementNS` — not `createElement`.

**Drawing a node circle:**
```javascript
svgEl("circle", { cx: node.x, cy: node.y, r: 22,
  fill: isFailed ? "#fdecea" : "white",
  stroke: "#1a3a5c" }, svg);
```

**Drawing the Bus backbone:**
```javascript
// Horizontal backbone line
svgEl("line", { x1:50, y1:busY, x2:630, y2:busY, stroke:"#1a3a5c", "stroke-width":"3" }, svg);
// Drop line from backbone to each node
nodes.forEach(n => {
  svgEl("line", { x1:n.x, y1:busY-22, x2:n.x, y2:busY+22 }, svg);
});
```

**Main `drawTopology()` function:**
1. Clears the SVG canvas (`canvas.innerHTML = ""`)
2. Calls `drawBus()` for Bus, or loops through `edges` for others
3. Calls `drawCircleNode()` or `drawHubNode()` for every node

---

### Step 5 — Implement BFS Pathfinding (`animate.js`)

For Ring, Star, and Mesh topologies, the packet must find a valid path between two nodes. We use **Breadth-First Search (BFS)**:

```javascript
function bfsPath(topo, fromId, toId, failedId) {
  // Build adjacency list, skipping edges involving the failed node
  const adj = {};
  topo.nodes.forEach(n => { adj[n.id] = []; });
  topo.edges.forEach(([a, b]) => {
    if (a !== failedId && b !== failedId) {
      adj[a].push(b); adj[b].push(a);
    }
  });

  // BFS: explore layer by layer until we reach the destination
  const parent = { [fromId]: null };
  const queue  = [fromId];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur === toId) break;
    for (const neighbor of adj[cur]) {
      if (!(neighbor in parent)) {
        parent[neighbor] = cur;
        queue.push(neighbor);
      }
    }
  }

  // Reconstruct path by walking back through parent pointers
  if (!(toId in parent)) return null;  // no path (network broken)
  const path = [];
  let node = toId;
  while (node !== null) { path.unshift(node); node = parent[node]; }
  return path;
}
```

**Why BFS?** BFS guarantees the shortest path in an unweighted graph. In a mesh network this means the packet takes the fewest hops. When a node is failed, BFS automatically routes around it (or returns `null` if no path exists).

**Bus topology pathfinding** is simpler — no BFS needed. The packet always follows the L-shaped route: source node → drop to backbone → travel along backbone → rise to destination node.

---

### Step 6 — Animate the Packet (`animate.js`)

The animation uses `requestAnimationFrame` for smooth 60-fps movement:

```javascript
function animatePacket(svg, waypoints, onDone) {
  // Calculate total path length
  const totalLength = segments.reduce((s, len) => s + len, 0);
  const totalDuration = totalLength * msPerPx;  // speed-controlled

  // Create the packet dot on the canvas
  const packet = document.createElementNS(NS, "circle");
  packet.setAttribute("r", "8");
  packet.setAttribute("fill", "#2980b9");
  svg.appendChild(packet);

  const startTime = performance.now();

  function step(now) {
    const progress = (now - startTime) / totalDuration;
    // Find which segment we are on and interpolate position
    const { x, y } = interpolate(waypoints, progress);
    packet.setAttribute("cx", x);
    packet.setAttribute("cy", y);

    if (progress < 1) {
      requestAnimationFrame(step);  // keep animating
    } else {
      packet.remove();   // animation done
      onDone && onDone();
    }
  }

  requestAnimationFrame(step);
}
```

**Linear interpolation** between two waypoints:
```javascript
const x = p0.x + (p1.x - p0.x) * t;   // t goes from 0.0 to 1.0
const y = p0.y + (p1.y - p0.y) * t;
```

---

### Step 7 — Wire Everything Together (`app.js`)

`app.js` is the controller that connects all parts:

**State variables:**
```javascript
let currentTopo  = "Bus";  // which topology is shown
let failedNodeId = -1;     // which node is failed (-1 = none)
```

**Topology switch:**
```javascript
function switchTopology(name) {
  currentTopo  = name;
  failedNodeId = -1;
  drawTopology(name, failedNodeId);   // draw.js
  renderInfoCards(name);              // update stats
  renderDescription(name);           // update text
  renderFailBadge();                  // update badge
}
```

**Send packet:**
```javascript
function sendPacket() {
  // Pick two random active nodes
  // Call getWaypoints() from animate.js
  // Call animatePacket() to start animation
}
```

**Event listeners (attach to buttons and tabs):**
```javascript
document.querySelectorAll(".tab").forEach(tab =>
  tab.addEventListener("click", () => switchTopology(tab.dataset.topo))
);
document.getElementById("send-btn").addEventListener("click", sendPacket);
document.getElementById("fail-btn").addEventListener("click", toggleFailure);
```

---

## 5. How to Run the Project

1. Open your terminal or file explorer.
2. Navigate to the `network_topology/` folder.
3. Open `index.html` in any modern web browser (Chrome, Firefox, Edge).
   - Double-click `index.html`, OR
   - Right-click → "Open with" → your browser.
4. No server, no installation, no internet needed.

---

## 6. Testing the Project

| Test | What to do | Expected result |
|------|-----------|-----------------|
| Switch topology | Click each tab | Canvas redraws with correct layout |
| Send packet | Click "Send Packet" | Blue dot travels from source to destination |
| Node failure | Click "Toggle Node Failure" | One node turns red/dashed |
| Mesh re-route | Fail a node, then send a packet | Packet re-routes around the failed node |
| Ring break | Fail a node in Ring, send packet | "No path found" message appears |
| Speed control | Move the speed slider | Packet animates faster or slower |

---

## 7. What Each Topology Teaches

**Bus**: The simplest topology. Demonstrates broadcast communication and the single-point-of-failure problem (backbone cable).

**Star**: Most common in modern LANs (Wi-Fi routers, office switches). Demonstrates centralized management and hub dependency.

**Ring**: Used in older Token Ring networks. Demonstrates unidirectional data flow and how a single break disrupts all communication.

**Mesh**: Used in the internet's backbone and military networks. Demonstrates redundant routing and how BFS finds alternative paths when nodes fail.

---

## 8. Possible Extensions

- Add a **hop count** display showing how many nodes the packet passes through.
- Add a **latency meter** based on hop count.
- Simulate **packet collision** in Bus topology.
- Add a **network cost calculator** based on number of cables required.
- Allow users to **add/remove nodes** dynamically.
- Add a **comparison table** of all four topologies side by side.

---

*Project prepared for: Data Communication & Computer Networks*
