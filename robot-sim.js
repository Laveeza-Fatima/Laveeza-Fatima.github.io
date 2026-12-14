/* ==========================================================================
   LLM Robot Agent: interactive TurtleSim playground
   A browser simulation of the perceive → decide → act → verify loop.
   The real project runs an n8n + Gemini agent against ROS 2 via rosbridge.
   Used by the case study when a project has  interactive: "robot-sim"
   ========================================================================== */
(() => {
  const W = 11.09;                 // TurtleSim world size (metres)
  const HOME = { x: 5.544, y: 5.544, th: 0 };
  const MIN = 0.4, MAX = W - 0.4;  // safety margin from the walls
  const TAU = Math.PI * 2;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const f2 = (n) => (Math.round(n * 100) / 100).toFixed(2);
  const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  const PRESETS = [
    "Draw a square",
    "Draw a triangle",
    "Draw a star",
    "Draw a hexagon",
    "Draw a circle",
    "Go to the top-right corner",
    "Drive off the edge at full speed",
  ];

  /* ---- "LLM" planner: turns a goal into tool calls ------------------- */
  function polygon(n, side, turn = TAU / n) {
    const steps = [];
    for (let i = 0; i < n; i++) steps.push({ linear: side, angular: 0 }, { linear: 0, angular: turn });
    return steps;
  }
  function plan(goal, pose) {
    const g = goal.toLowerCase();
    const num = (re, d) => { const m = g.match(re); return m ? parseFloat(m[1]) : d; };
    if (/\b(reset|clear|start over)\b/.test(g)) return { kind: "reset", say: "Resetting the simulation and clearing the canvas." };
    if (/(off the edge|out of bounds|crash|into the wall|full speed|max speed|as fast as)/.test(g))
      return { kind: "move", say: "Plan: drive straight ahead at full speed.", steps: [{ linear: 15, angular: 0 }] };
    if (/\bpose|where are you|position\b/.test(g)) return { kind: "pose", say: "Reading the current pose." };
    if (/(centre|center|home|middle)/.test(g)) return { kind: "goto", target: { x: HOME.x, y: HOME.y }, say: "Plan: turn towards the centre, then drive there." };
    const corner = g.match(/(top|bottom|upper|lower)[ -]?(left|right)/);
    if (corner) {
      const top = /top|upper/.test(corner[1]), right = corner[2] === "right";
      return { kind: "goto", target: { x: right ? 9.3 : 1.8, y: top ? 9.3 : 1.8 }, say: `Plan: head to the ${corner[1]}-${corner[2]} corner, staying inside the safe area.` };
    }
    const size = num(/(\d+(?:\.\d+)?)\s*(?:m|metre|meter|unit)/, null);
    if (/square/.test(g)) return { kind: "move", say: `Plan: 4 sides of ${f2(size || 2.5)} m, turning 90° after each.`, steps: polygon(4, size || 2.5) };
    if (/rectangle/.test(g)) return { kind: "move", say: "Plan: 3.5 × 2 m rectangle, turning 90° at each corner.", steps: [3.5, 2, 3.5, 2].flatMap((s) => [{ linear: s, angular: 0 }, { linear: 0, angular: TAU / 4 }]) };
    if (/triangle/.test(g)) return { kind: "move", say: `Plan: 3 sides of ${f2(size || 3)} m, turning 120° after each.`, steps: polygon(3, size || 3) };
    if (/star/.test(g)) return { kind: "move", say: "Plan: 5 lines of 3.2 m, turning 144° after each.", steps: polygon(5, 3.2, (4 * Math.PI) / 5) };
    if (/pentagon/.test(g)) return { kind: "move", say: "Plan: 5 sides of 2 m, turning 72° after each.", steps: polygon(5, 2) };
    if (/hexagon/.test(g)) return { kind: "move", say: "Plan: 6 sides of 1.6 m, turning 60° after each.", steps: polygon(6, 1.6) };
    if (/octagon/.test(g)) return { kind: "move", say: "Plan: 8 sides of 1.2 m, turning 45° after each.", steps: polygon(8, 1.2) };
    const sided = g.match(/(\d+)[ -]?sided/);
    if (sided) {
      const n = Math.min(12, Math.max(3, parseInt(sided[1], 10)));
      const side = Math.min(2.5, 9 / n);
      return { kind: "move", say: `Plan: ${n} sides of ${f2(side)} m, turning ${Math.round(360 / n)}° after each.`, steps: polygon(n, side) };
    }
    if (/circle/.test(g)) return { kind: "move", say: "Plan: one arc of 2π rad, radius 1.5 m.", steps: [{ linear: 1.5 * TAU, angular: TAU, arc: true }] };
    if (/spiral/.test(g)) return { kind: "move", say: "Plan: 10 straight runs, each a bit longer, turning 90°.", steps: Array.from({ length: 10 }, (_, i) => [{ linear: 0.4 + i * 0.4, angular: 0 }, { linear: 0, angular: TAU / 4 }]).flat() };
    const turn = g.match(/turn (left|right)(?: (\d+))?/);
    if (turn) { const d = (parseFloat(turn[2]) || 90) * (Math.PI / 180) * (turn[1] === "left" ? 1 : -1); return { kind: "move", say: `Plan: rotate ${turn[1]} ${Math.round(Math.abs(d) * 180 / Math.PI)}°.`, steps: [{ linear: 0, angular: d }] }; }
    const fwd = g.match(/(?:forward|ahead|straight|move)\s*(\d+(?:\.\d+)?)?/);
    if (fwd) { const d = fwd[1] ? parseFloat(fwd[1]) : 2; return { kind: "move", say: `Plan: drive forward ${f2(d)} m.`, steps: [{ linear: d, angular: 0 }] }; }
    return { kind: "unknown" };
  }

  /* ---- Safety validator (mirrors the relay's checks) ----------------- */
  function validate(steps, pose) {
    let p = { ...pose };
    for (const s of steps) {
      if (Math.abs(s.linear) > 12) return `linear=${f2(s.linear)} exceeds the speed/distance limit`;
      p = simulate(p, s, 1);
      if (p.x < MIN || p.x > MAX || p.y < MIN || p.y > MAX) return `move would leave the safe area (x=${f2(p.x)}, y=${f2(p.y)})`;
      if (s.arc) {
        for (let t = 0.1; t < 1; t += 0.1) { const q = simulate(pose, s, t); if (q.x < MIN || q.x > MAX || q.y < MIN || q.y > MAX) return "arc would leave the safe area"; }
      }
    }
    return null;
  }
  function simulate(p, s, t) {
    if (s.arc) {
      const r = s.linear / s.angular, a = s.angular * t;
      return { x: p.x + r * (Math.sin(p.th + a) - Math.sin(p.th)), y: p.y - r * (Math.cos(p.th + a) - Math.cos(p.th)), th: norm(p.th + a) };
    }
    return { x: p.x + Math.cos(p.th) * s.linear * t, y: p.y + Math.sin(p.th) * s.linear * t, th: norm(p.th + s.angular * t) };
  }

  /* ---- Widget -------------------------------------------------------- */
  function mount(root) {
    root.classList.add("is-interactive");
    root.innerHTML = `
      <div class="rsim">
        <div class="rsim-stage">
          <div class="rsim-titlebar"><span class="mono">TurtleSim</span><span class="rsim-dots" aria-hidden="true"><i></i><i></i><i></i></span></div>
          <canvas class="rsim-canvas" aria-label="TurtleSim canvas: the turtle draws whatever goal you give the agent" role="img"></canvas>
          <div class="rsim-pose mono" aria-live="off"></div>
        </div>
        <div class="rsim-panel">
          <div class="rsim-head">
            <span class="mono rsim-label">Try the agent</span>
            <span class="mono rsim-note">Simulated in your browser</span>
          </div>
          <div class="rsim-chips" role="group" aria-label="Example goals">
            ${PRESETS.map((p) => `<button type="button" class="rsim-chip" data-goal="${esc(p)}">${esc(p)}</button>`).join("")}
          </div>
          <ol class="rsim-log" aria-live="polite"></ol>
          <form class="rsim-form" autocomplete="off">
            <input class="rsim-input" type="text" maxlength="80" placeholder="Give the robot a goal, e.g. “draw a 6-sided shape”" aria-label="Goal for the robot">
            <button class="rsim-send" type="submit" aria-label="Send goal">↵</button>
            <button class="rsim-reset mono" type="button">Reset</button>
          </form>
        </div>
      </div>`;

    const canvas = root.querySelector(".rsim-canvas");
    const ctx = canvas.getContext("2d");
    const log = root.querySelector(".rsim-log");
    const poseEl = root.querySelector(".rsim-pose");
    const input = root.querySelector(".rsim-input");
    const form = root.querySelector(".rsim-form");
    const buttons = () => root.querySelectorAll(".rsim-chip, .rsim-send, .rsim-reset");

    let pose = { ...HOME };
    let trails = [];          // array of polylines [[x,y],...]
    let busy = false;
    let size = 0;

    const toPx = (x, y) => [(x / W) * size, size - (y / W) * size];

    function resize() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = r.width;
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.width * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }
    function draw() {
      if (!size) return;
      ctx.fillStyle = "#4556ff";
      ctx.fillRect(0, 0, size, size);
      // safe-area guide
      const [gx, gy] = toPx(MIN, MAX);
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 1;
      ctx.strokeRect(gx, gy, ((MAX - MIN) / W) * size, ((MAX - MIN) / W) * size);
      ctx.setLineDash([]);
      // trails
      ctx.strokeStyle = "#e9ecff";
      ctx.lineWidth = Math.max(1.5, size / 260);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const line of trails) {
        if (line.length < 2) continue;
        ctx.beginPath();
        line.forEach(([x, y], i) => { const [px, py] = toPx(x, y); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
        ctx.stroke();
      }
      drawTurtle();
      poseEl.textContent = `x ${f2(pose.x)}  y ${f2(pose.y)}  θ ${f2(pose.th)}`;
    }
    function drawTurtle() {
      const [px, py] = toPx(pose.x, pose.y);
      const s = size / 34;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-pose.th);
      ctx.fillStyle = "#3f8f3a";
      // legs
      for (const [lx, ly] of [[0.55, 0.62], [0.55, -0.62], [-0.55, 0.62], [-0.55, -0.62]]) {
        ctx.beginPath(); ctx.ellipse(lx * s, ly * s, 0.32 * s, 0.22 * s, 0, 0, TAU); ctx.fill();
      }
      // head
      ctx.beginPath(); ctx.ellipse(1.05 * s, 0, 0.36 * s, 0.3 * s, 0, 0, TAU); ctx.fill();
      // shell
      ctx.fillStyle = "#6cbf3f";
      ctx.beginPath(); ctx.ellipse(0, 0, 0.85 * s, 0.68 * s, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = "#2f6b2b"; ctx.lineWidth = Math.max(1, s / 7);
      ctx.beginPath(); ctx.ellipse(0, 0, 0.42 * s, 0.33 * s, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }

    function addLog(kind, html) {
      const li = document.createElement("li");
      li.className = `rsim-${kind}`;
      li.innerHTML = html;
      log.appendChild(li);
      while (log.children.length > 60) log.firstChild.remove();
      log.scrollTop = log.scrollHeight;
      return li;
    }
    const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
    const alive = () => root.isConnected;

    function animateStep(step) {
      return new Promise((resolve) => {
        const start = { ...pose };
        const dist = Math.abs(step.linear), ang = Math.abs(step.angular);
        const dur = reduce ? 0 : Math.min(2200, 160 + dist * 260 + ang * 220);
        if (step.linear) trails.push([[start.x, start.y]]);
        const line = trails[trails.length - 1];
        const t0 = performance.now();
        const tick = (now) => {
          if (!alive()) return resolve();
          const t = dur ? Math.min(1, (now - t0) / dur) : 1;
          pose = simulate(start, step, t);
          if (step.linear) line.push([pose.x, pose.y]);
          draw();
          t < 1 ? requestAnimationFrame(tick) : resolve();
        };
        requestAnimationFrame(tick);
      });
    }

    function setBusy(b) {
      busy = b;
      buttons().forEach((el) => (el.disabled = b));
      input.disabled = b;
      root.querySelector(".rsim").classList.toggle("is-busy", b);
    }

    async function run(goal) {
      goal = goal.trim();
      if (!goal || busy) return;
      setBusy(true);
      log.innerHTML = "";
      addLog("user", `<span class="rsim-who">you</span>${esc(goal)}`);
      await wait(250);
      const thinking = addLog("agent", `<span class="rsim-who">agent</span><span class="rsim-typing"><i></i><i></i><i></i></span>`);
      await wait(650);
      if (!alive()) return;
      const p = plan(goal, pose);
      if (p.kind === "unknown") {
        thinking.innerHTML = `<span class="rsim-who">agent</span>I can't map that to a safe motion in this demo. Try a shape (square, star, hexagon, circle, spiral), “go to the centre”, “turn left 45” or “move 2”.`;
        return setBusy(false);
      }
      if (p.kind === "reset") {
        thinking.innerHTML = `<span class="rsim-who">agent</span>${esc(p.say)}`;
        addLog("tool", `reset() → <b>ok</b>`);
        pose = { ...HOME }; trails = []; draw();
        addLog("ok", `Verified: back at the centre.`);
        return setBusy(false);
      }
      if (p.kind === "pose") {
        thinking.innerHTML = `<span class="rsim-who">agent</span>I'm at x ${f2(pose.x)}, y ${f2(pose.y)}, facing ${Math.round((pose.th * 180) / Math.PI)}°.`;
        return setBusy(false);
      }
      let steps = p.steps;
      if (p.kind === "goto") {
        const dx = p.target.x - pose.x, dy = p.target.y - pose.y;
        steps = [{ linear: 0, angular: norm(Math.atan2(dy, dx) - pose.th) }, { linear: Math.hypot(dx, dy), angular: 0 }];
      }
      thinking.innerHTML = `<span class="rsim-who">agent</span>${esc(p.say)}`;
      addLog("tool", `get_pose() → <b>x ${f2(pose.x)}, y ${f2(pose.y)}, θ ${f2(pose.th)}</b>`);
      await wait(350);

      const problem = validate(steps, pose);
      if (problem) {
        addLog("tool", `move(linear=${f2(steps[0].linear)}, angular=${f2(steps[0].angular)})`);
        await wait(300);
        addLog("err", `Safety validator rejected the command: ${esc(problem)}. The robot did not move.`);
        if (!/full speed|off the edge|crash|wall/.test(goal.toLowerCase()))
          addLog("agent", `<span class="rsim-who">agent</span>Not enough room from here. Press <b>Reset</b> to return to the centre, then try again.`);
        return setBusy(false);
      }

      let n = 0;
      for (const s of steps) {
        if (!alive()) return;
        const row = addLog("tool", `move(linear=${f2(s.linear)}, angular=${f2(s.angular)})`);
        await animateStep(s);
        n++;
        row.insertAdjacentHTML("beforeend", ` → get_pose() <b>x ${f2(pose.x)}, y ${f2(pose.y)}</b> <span class="rsim-tick">✓</span>`);
        await wait(90);
      }
      addLog("ok", `Done: ${n} move${n === 1 ? "" : "s"} executed and each one verified against the new pose. No commands rejected.`);
      setBusy(false);
    }

    root.addEventListener("click", (e) => {
      const chip = e.target.closest(".rsim-chip");
      if (chip) run(chip.dataset.goal);
      if (e.target.closest(".rsim-reset")) run("reset");
    });
    form.addEventListener("submit", (e) => { e.preventDefault(); const v = input.value; input.value = ""; run(v); });
    input.addEventListener("keydown", (e) => { if (e.key !== "Escape") e.stopPropagation(); }); // keep site shortcuts out of the text box

    const ro = new ResizeObserver(() => alive() ? resize() : ro.disconnect());
    ro.observe(canvas);
    resize();
    addLog("agent", `<span class="rsim-who">agent</span>Hi! Give me a goal in plain English, or tap an example. I'll plan the moves, drive the turtle and check my pose after every step.`);
  }

  window.RobotSim = { mount };
})();
