// =============================================
// draw.js
// Responsible for rendering the SVG canvas:
// nodes, edges, bus backbone, and hub shapes.
// =============================================

const NS = "http://www.w3.org/2000/svg";  // SVG namespace

/**
 * Helper: create an SVG element with attributes.
 * @param {string} tag   - SVG element tag name
 * @param {object} attrs - key/value attribute pairs
 * @param {SVGElement} parent - optional parent to append to
 */
function svgEl(tag, attrs = {}, parent = null) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  if (parent) parent.appendChild(el);
  return el;
}

/**
 * Draw the arrow marker definition used by all edges.
 * Must be added to <defs> at the start of every SVG render.
 */
function addArrowMarker(svg) {
  const defs   = svgEl("defs", {}, svg);
  const marker = svgEl("marker", {
    id: "arrowhead",
    viewBox: "0 0 10 10",
    refX: "8", refY: "5",
    markerWidth: "5", markerHeight: "5",
    orient: "auto-start-reverse"
  }, defs);
  svgEl("path", {
    d: "M2 1L8 5L2 9",
    fill: "none",
    stroke: "#999",
    "stroke-width": "1.5",
    "stroke-linecap": "round",
    "stroke-linejoin": "round"
  }, marker);
}

/**
 * Draw a standard circle node (computers/workstations).
 * Turns red if the node is marked as failed.
 */
function drawCircleNode(svg, node, isFailed) {
  const g = svgEl("g", {}, svg);

  // Circle background
  svgEl("circle", {
    cx: node.x, cy: node.y, r: 22,
    fill:   isFailed ? "#fdecea" : "white",
    stroke: isFailed ? "#c0392b" : "#1a3a5c",
    "stroke-width": isFailed ? "2.5" : "1.5"
  }, g);

  // Label text
  const txt = svgEl("text", {
    x: node.x, y: node.y,
    "text-anchor": "middle",
    "dominant-baseline": "central",
    "font-size": "12",
    "font-weight": "600",
    "font-family": "Arial, sans-serif",
    fill: isFailed ? "#c0392b" : "#1a3a5c"
  }, g);
  txt.textContent = node.label;

  // X mark if failed
  if (isFailed) {
    svgEl("text", {
      x: node.x + 14, y: node.y - 14,
      "font-size": "13",
      "font-family": "Arial",
      fill: "#c0392b"
    }, g).textContent = "✕";
  }

  return g;
}

/**
 * Draw the Hub rectangle used in Star topology.
 */
function drawHubNode(svg, node, isFailed) {
  const g = svgEl("g", {}, svg);

  svgEl("rect", {
    x: node.x - 26, y: node.y - 16,
    width: 52, height: 32, rx: 7,
    fill:   isFailed ? "#fdecea" : "#eef3f8",
    stroke: isFailed ? "#c0392b" : "#1a3a5c",
    "stroke-width": "2"
  }, g);

  const txt = svgEl("text", {
    x: node.x, y: node.y,
    "text-anchor": "middle",
    "dominant-baseline": "central",
    "font-size": "11",
    "font-weight": "700",
    "font-family": "Arial, sans-serif",
    fill: isFailed ? "#c0392b" : "#1a3a5c"
  }, g);
  txt.textContent = node.label;

  return g;
}

/**
 * Draw a connection edge (line) between two nodes.
 * Dashes the line if either endpoint is failed.
 */
function drawEdge(svg, na, nb, failed) {
  svgEl("line", {
    x1: na.x, y1: na.y,
    x2: nb.x, y2: nb.y,
    stroke:           failed ? "#e0c0c0" : "#aac0d8",
    "stroke-width":   failed ? "1"       : "1.8",
    "stroke-dasharray": failed ? "5 4"  : "none"
  }, svg);
}

/**
 * Draw the Bus topology backbone + drop lines.
 */
function drawBus(svg, nodes, busY, failedId) {
  // Backbone cable
  svgEl("line", {
    x1: 50, y1: busY, x2: 630, y2: busY,
    stroke: "#1a3a5c", "stroke-width": "3", "stroke-linecap": "round"
  }, svg);

  // Terminators at each end
  svgEl("rect", { x: 40, y: busY - 10, width: 10, height: 20, rx: 3, fill: "#1a3a5c" }, svg);
  svgEl("rect", { x: 630, y: busY - 10, width: 10, height: 20, rx: 3, fill: "#1a3a5c" }, svg);

  // Drop line from bus to each node
  nodes.forEach(n => {
    const failed = n.id === failedId;
    svgEl("line", {
      x1: n.x, y1: busY - 22,
      x2: n.x, y2: busY + 22,
      stroke: failed ? "#e0c0c0" : "#aac0d8",
      "stroke-width": "2"
    }, svg);
  });
}

/**
 * Main render function — clears canvas and redraws everything.
 * Called whenever topology or failed node changes.
 */
function drawTopology(name, failedNode) {
  const canvas = document.getElementById("canvas");
  canvas.innerHTML = "";

  const t = TOPOLOGIES[name];

  // Arrow marker for any directed edges
  addArrowMarker(canvas);

  // ── Bus backbone ──
  if (name === "Bus") {
    drawBus(canvas, t.nodes, t.bus.y, failedNode);
  }

  // ── Edges (non-bus topologies) ──
  if (name !== "Bus") {
    t.edges.forEach(([a, b]) => {
      const na     = t.nodes[a];
      const nb     = t.nodes[b];
      const failed = (a === failedNode || b === failedNode);
      drawEdge(canvas, na, nb, failed);
    });
  }

  // ── Nodes ──
  t.nodes.forEach(n => {
    const failed = n.id === failedNode;
    if (n.isHub) {
      drawHubNode(canvas, n, failed);
    } else {
      drawCircleNode(canvas, n, failed);
    }
  });
}
