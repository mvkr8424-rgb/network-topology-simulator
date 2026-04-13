// =============================================
// animate.js
// Handles:
//  - BFS pathfinding between nodes
//  - Building coordinate waypoints for the packet
//  - Animating the packet dot along the path
// =============================================

let activeAnimFrame = null;   // tracks current rAF so we can cancel it

// ─────────────────────────────────────────────
// PATHFINDING
// ─────────────────────────────────────────────

/**
 * BFS shortest-path between two node IDs.
 * Skips edges that involve the failed node.
 *
 * @param {object} topo      - topology object from TOPOLOGIES
 * @param {number} fromId    - source node id
 * @param {number} toId      - destination node id
 * @param {number} failedId  - node id that is currently failed (-1 = none)
 * @returns {number[]|null}  - array of node ids forming the path, or null if unreachable
 */
function bfsPath(topo, fromId, toId, failedId) {
  // Build adjacency list (skip failed node)
  const adj = {};
  topo.nodes.forEach(n => { adj[n.id] = []; });

  topo.edges.forEach(([a, b]) => {
    if (a !== failedId && b !== failedId) {
      adj[a].push(b);
      adj[b].push(a);
    }
  });

  // BFS
  const parent  = { [fromId]: null };
  const queue   = [fromId];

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

  // Reconstruct path
  if (!(toId in parent)) return null;

  const path = [];
  let node = toId;
  while (node !== null) {
    path.unshift(node);
    node = parent[node];
  }
  return path;
}

/**
 * Get the list of {x, y} waypoints for a packet to follow.
 *
 * Bus topology:  node → bus backbone → destination node (L-shaped path)
 * Other topologies: use BFS to find shortest path through edges
 */
function getWaypoints(topoName, topo, fromId, toId, failedId) {
  if (topoName === "Bus") {
    // Only travel if neither endpoint is failed
    if (fromId === failedId || toId === failedId) return null;
    const na   = topo.nodes[fromId];
    const nb   = topo.nodes[toId];
    const busY = topo.bus.y;
    return [
      { x: na.x, y: na.y },       // start at source node
      { x: na.x, y: busY },       // drop down to bus
      { x: nb.x, y: busY },       // travel along bus
      { x: nb.x, y: nb.y }        // rise to destination
    ];
  }

  // Non-bus: BFS path → convert node ids to coordinates
  const nodeIds = bfsPath(topo, fromId, toId, failedId);
  if (!nodeIds) return null;

  return nodeIds.map(id => ({ x: topo.nodes[id].x, y: topo.nodes[id].y }));
}

// ─────────────────────────────────────────────
// ANIMATION
// ─────────────────────────────────────────────

/**
 * Animate a packet dot along a list of {x, y} waypoints.
 *
 * Uses requestAnimationFrame for smooth movement.
 * The packet travels at a speed determined by the speed slider (1–5).
 *
 * @param {SVGElement}  svg       - the SVG canvas element
 * @param {{x,y}[]}     waypoints - ordered list of coordinates
 * @param {Function}    onDone    - callback when animation finishes
 */
function animatePacket(svg, waypoints, onDone) {
  if (!waypoints || waypoints.length < 2) {
    onDone && onDone();
    return;
  }

  // Cancel any in-progress animation
  if (activeAnimFrame) {
    cancelAnimationFrame(activeAnimFrame);
    // Remove any leftover packet dots from the last run
    svg.querySelectorAll(".packet").forEach(el => el.remove());
  }

  // Speed slider: 1 = slowest, 5 = fastest
  // We invert it for duration: slower speed = more frames needed
  const speedLevel = parseInt(document.getElementById("speed-slider").value);
  const msPerPx    = [0, 6, 4.5, 3, 2, 1][speedLevel]; // ms per pixel of travel

  // Calculate total path length (sum of segment lengths)
  let totalLength = 0;
  const segments  = [];
  for (let i = 1; i < waypoints.length; i++) {
    const dx  = waypoints[i].x - waypoints[i - 1].x;
    const dy  = waypoints[i].y - waypoints[i - 1].y;
    const len = Math.hypot(dx, dy);
    segments.push(len);
    totalLength += len;
  }

  const totalDuration = totalLength * msPerPx;  // ms

  // Create packet circle on the SVG
  const NS     = "http://www.w3.org/2000/svg";
  const packet = document.createElementNS(NS, "circle");
  packet.setAttribute("r",       "8");
  packet.setAttribute("fill",    "#2980b9");
  packet.setAttribute("opacity", "0.92");
  packet.setAttribute("class",   "packet");

  // Inner white dot for visual clarity
  const inner = document.createElementNS(NS, "circle");
  inner.setAttribute("r",       "3");
  inner.setAttribute("fill",    "white");
  inner.setAttribute("opacity", "0.7");
  inner.setAttribute("class",   "packet");

  svg.appendChild(packet);
  svg.appendChild(inner);

  const startTime = performance.now();

  function step(now) {
    const elapsed  = now - startTime;
    const progress = Math.min(elapsed / totalDuration, 1);

    // Find which segment we are on
    let remaining = progress * totalLength;
    let segIdx    = 0;
    while (segIdx < segments.length - 1 && remaining > segments[segIdx]) {
      remaining -= segments[segIdx];
      segIdx++;
    }

    const t  = segments[segIdx] > 0 ? remaining / segments[segIdx] : 1;
    const p0 = waypoints[segIdx];
    const p1 = waypoints[segIdx + 1];

    const x = p0.x + (p1.x - p0.x) * t;
    const y = p0.y + (p1.y - p0.y) * t;

    packet.setAttribute("cx", x);
    packet.setAttribute("cy", y);
    inner.setAttribute("cx", x);
    inner.setAttribute("cy", y);

    if (progress < 1) {
      activeAnimFrame = requestAnimationFrame(step);
    } else {
      // Animation complete — remove packet and call callback
      packet.remove();
      inner.remove();
      activeAnimFrame = null;
      onDone && onDone();
    }
  }

  activeAnimFrame = requestAnimationFrame(step);
}
