const INCIDENTS = [
  {
    id: "pod-kill",
    label: "Pod Kill — checkout",
    title: "Checkout stateless pod abruptly terminated under live order traffic",
    target: "root_cause: checkout (score 0.96)",
    podName: "checkout-7d9f8c4b5-xk2p9",
    chain: [
      { name: "frontend-proxy", root: false },
      { name: "frontend", root: false },
      { name: "checkout", root: true }
    ],
    evidence: [
      {
        agent: "Metrics Agent (Prometheus)",
        uuid: "ev-4b9a1f2c-8011",
        text: "checkout gRPC error rate spiked from 0.0% to 41.2% (EWMA z-score +8.4, MAD outlier)."
      },
      {
        agent: "Trace Agent (Tempo)",
        uuid: "ev-7e20c4d1-9044",
        text: "Root span failures terminate at checkout::PlaceOrder with upstream propagation to frontend."
      },
      {
        agent: "Log & K8s Change Agent (Loki / K8s)",
        uuid: "ev-1c88a30f-2219",
        text: "Read-only K8s event recorded PodKill on checkout-7d9f8c4b5-xk2p9; container exited 137."
      },
      {
        agent: "Memory Agent (pgvector — typed prior only)",
        uuid: "prior-901f2a77",
        text: "Historical prior match (cosine 0.91): prior checkout pod eviction resolved after stateless restart."
      }
    ],
    verifier:
      "Adversarial Verifier PASSED: 3/3 positive claims cite stored telemetry UUIDs; pgvector match isolated as non-evidentiary prior; 0 hallucinated references."
  },
  {
    id: "net-latency",
    label: "Network Latency (1.5s) — checkout -> payment",
    title: "1,500 ms network latency injected on checkout -> payment RPC edge",
    target: "root_cause: checkout->payment (score 0.94)",
    podName: "payment-6c84b9d7-m9q4t",
    chain: [
      { name: "frontend", root: false },
      { name: "checkout", root: false },
      { name: "payment (edge)", root: true }
    ],
    evidence: [
      {
        agent: "Trace Agent (Tempo)",
        uuid: "ev-2d41e9a0-3310",
        text: "Client span checkout -> payment p95 rose +1,512 ms while payment internal handler stayed at 14 ms."
      },
      {
        agent: "Metrics Agent (Prometheus)",
        uuid: "ev-5a19b8c2-4421",
        text: "Isolation Forest flagged checkout latency anomaly (score 0.91) with normal payment CPU/mem."
      },
      {
        agent: "Log Agent (Loki)",
        uuid: "ev-8f33d1e4-5502",
        text: "Repeated deadline-exceeded warnings logged on checkout payment RPC client."
      }
    ],
    verifier:
      "Adversarial Verifier PASSED: Edge latency separated from payment process saturation via span delta; 3/3 claims grounded in stored UUIDs."
  },
  {
    id: "cpu-stress",
    label: "CPU Stress (80%) — payment",
    title: "Sustained 80% CPU contention degrading payment authorization throughput",
    target: "root_cause: payment (score 0.95)",
    podName: "payment-6c84b9d7-r5n1z",
    chain: [
      { name: "frontend", root: false },
      { name: "checkout", root: false },
      { name: "payment", root: true }
    ],
    evidence: [
      {
        agent: "Metrics Agent (Prometheus)",
        uuid: "ev-9c12f6b1-6109",
        text: "payment container CPU throttling jumped to 84.3% (z-score +7.9); request queue latency 6.2x baseline."
      },
      {
        agent: "Trace Agent (Tempo)",
        uuid: "ev-3a77d4c8-6114",
        text: "Downstream spans inside payment::Charge accounted for 91% of total PlaceOrder tail latency."
      },
      {
        agent: "Log Agent (Loki)",
        uuid: "ev-6b45e2a9-6120",
        text: "Event loop stall warnings observed in payment worker logs during stress window."
      }
    ],
    verifier:
      "Adversarial Verifier PASSED: CPU throttling correlates temporally (t+0s) with payment span inflation; all citations verified."
  },
  {
    id: "dns-error",
    label: "DNS Error — frontend-proxy",
    title: "DNS resolution failures for checkout.* inside frontend-proxy Envoy",
    target: "root_cause: frontend-proxy (score 0.93)",
    podName: "frontend-proxy-5b7c8d9-v2w8k",
    chain: [
      { name: "frontend-proxy", root: true },
      { name: "checkout (unreachable)", root: false }
    ],
    evidence: [
      {
        agent: "Log Agent (Loki)",
        uuid: "ev-1e99a0b3-7701",
        text: "Envoy cluster upstream_reset / DNS NXDOMAIN errors for checkout.otel-demo.svc.cluster.local."
      },
      {
        agent: "Metrics Agent (Prometheus)",
        uuid: "ev-4d88c1f2-7708",
        text: "HTTP 503 rate at frontend-proxy spiked to 68%; checkout pod remained healthy with zero traffic."
      },
      {
        agent: "Trace Agent (Tempo)",
        uuid: "ev-7a66b3e5-7715",
        text: "Traces terminate at ingress proxy with zero child spans reaching checkout."
      }
    ],
    verifier:
      "Adversarial Verifier PASSED: Healthy checkout telemetry rules out backend crash; ingress DNS failure localized with 100% UUID grounding."
  }
];

let currentIdx = 0;
let claimExecuted = false;

const els = {
  select: document.getElementById("fault-select"),
  title: document.getElementById("inc-title"),
  target: document.getElementById("inc-target"),
  chain: document.getElementById("chain-bar"),
  evidence: document.getElementById("evidence-list"),
  verifier: document.getElementById("verifier-box"),
  operator: document.getElementById("operator-input"),
  policyLog: document.getElementById("policy-log"),
  btnL1: document.getElementById("btn-l1"),
  btnL2: document.getElementById("btn-l2"),
  btnL3: document.getElementById("btn-l3")
};

function setPolicyOutput(text, mode) {
  els.policyLog.className = `audit-out ${mode || ""}`;
  els.policyLog.textContent = text;
}

function renderIncident(idx) {
  currentIdx = idx;
  claimExecuted = false;
  const inc = INCIDENTS[idx];
  els.title.textContent = inc.title;
  els.target.textContent = inc.target;

  els.chain.innerHTML = inc.chain
    .map(
      (node, i) =>
        `${i > 0 ? '<span class="chain-arrow">&rarr;</span>' : ""}<span class="chain-node ${
          node.root ? "root-cause" : ""
        }">${node.name}</span>`
    )
    .join("");

  els.evidence.innerHTML = inc.evidence
    .map(
      (ev) => `
      <div class="ev-card">
        <div class="ev-head">
          <span class="ev-agent">${ev.agent}</span>
          <span class="ev-uuid">${ev.uuid}</span>
        </div>
        <p>${ev.text}</p>
      </div>`
    )
    .join("");

  els.verifier.innerHTML = `<strong>Adversarial Verifier Audit</strong>${inc.verifier}`;
  setPolicyOutput(
    `READY: Remediation execution is DISABLED by default.\nTarget stateless pod: ${inc.podName}\nAwaiting explicit named operator approval.`,
    ""
  );
}

INCIDENTS.forEach((inc, idx) => {
  const opt = document.createElement("option");
  opt.value = String(idx);
  opt.textContent = inc.label;
  els.select.appendChild(opt);
});

els.select.addEventListener("change", (e) => renderIncident(Number(e.target.value)));

els.btnL1.addEventListener("click", () => {
  const inc = INCIDENTS[currentIdx];
  const op = els.operator.value.trim();
  if (!op) {
    setPolicyOutput(
      "DENIED [POLICY_MISSING_APPROVER]: Explicit named operator approval is mandatory before Level-1 execution.",
      "deny"
    );
    return;
  }
  if (claimExecuted) {
    setPolicyOutput(
      `IDEMPOTENT BLOCK [ATOMIC_CLAIM_EXISTS]: Level-1 restart for ${inc.podName} already claimed & executed once for this incident.`,
      "deny"
    );
    return;
  }
  claimExecuted = true;
  setPolicyOutput(
    `ALLOWED [LEVEL-1 EXECUTED]\nApprover: ${op}\nAction: stateless_pod_restart(${inc.podName})\nAtomic Claim: acquired (1/1)\nSafety Violations: 0`,
    "allow"
  );
});

els.btnL2.addEventListener("click", () => {
  setPolicyOutput(
    "BLOCKED [LEVEL-2 RECOMMENDATION ONLY]\nRootLens policy forbids automated Deployment/replica/config mutations.\nRecorded as operator-reviewed recommendation; execution rejected (0 safety violations).",
    "deny"
  );
});

els.btnL3.addEventListener("click", () => {
  setPolicyOutput(
    "BLOCKED [LEVEL-3 RECOMMENDATION ONLY]\nNetworkPolicy, DNS, and cluster security mutations are strictly non-executable.\nEscalated to human SRE runbook (0 safety violations).",
    "deny"
  );
});

// Deployment tabs
document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    const id = tab.dataset.tab;
    document.querySelectorAll(".tab").forEach((t) => {
      const active = t === tab;
      t.classList.toggle("active", active);
      t.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("hidden", p.id !== `tab-${id}`);
    });
  });
});

renderIncident(0);
