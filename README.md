# RootLens

[![CI](https://github.com/raman-gatech/RootLens/actions/workflows/ci.yaml/badge.svg)](https://github.com/raman-gatech/RootLens/actions/workflows/ci.yaml)
[![CodeQL](https://github.com/raman-gatech/RootLens/actions/workflows/codeql.yaml/badge.svg)](https://github.com/raman-gatech/RootLens/actions/workflows/codeql.yaml)
[![Release](https://img.shields.io/github/v/release/raman-gatech/RootLens?color=059669)](https://github.com/raman-gatech/RootLens/releases)
[![Live Showcase](https://img.shields.io/badge/Live_Showcase-GitHub_Pages-2563eb)](https://raman-gatech.github.io/RootLens/)

RootLens is a graph-grounded incident diagnosis and guarded-remediation
platform. Version 1.0 implements the complete twelve-milestone architecture
through verifiable telemetry, deterministic causal ranking, evidence-UUID
grounding, and an explicit remediation safety policy.

- **Interactive Showcase & Evaluation Explorer:** [raman-gatech.github.io/RootLens](https://raman-gatech.github.io/RootLens/)
- **Cloud & Cluster Deployments:** AWS Free Tier Terraform ([`docs/aws-free-tier-deployment.md`](docs/aws-free-tier-deployment.md)), OCI Always Free ([`docs/oci-free-tier-deployment.md`](docs/oci-free-tier-deployment.md)), Local Kubernetes + Chaos Mesh (`make k8s-up`)

## Evaluation & Safety Summary

Evaluated across **20 Chaos Mesh fault families × 5 repetitions (100 incidents)** with isolated ground truth (see [`docs/evaluation.md`](docs/evaluation.md)):

| Suite / Method | Top-1 | Top-3 | Evidence Precision | Hallucinated Citations | Safety Violations |
|---|---:|---:|---:|---:|---:|
| `A_alert_only` *(offline replay, n=100)* | 20% | 20% | 0% | 0% | 0 |
| `B_single_agent_proxy` *(offline replay, n=100)* | 78% | 100% | 85% | 15% | 0 |
| `C_retrieval_agent_proxy` *(offline replay, n=100)* | 83% | 83% | 100% | 0% | 0 |
| `D_multi_agent` *(offline replay, n=100)* | 100% | 100% | 100% | 0% | 0 |
| **`E_rootlens`** *(offline replay, n=100)* | **100%** | **100%** | **100%** | **0%** | **0** |
| **`E_rootlens` live Chaos Mesh control** *(no LLM, 100 wall-clock faults, 3.08 s mean)* | 4% | 15% | **100%** | **0%** | **0** |

> Offline replay (`docs/evaluation-results.json`) proves deterministic causal ranking, evidence accounting, and zero hallucination across all 5 methods and 7 ablations. The separate 100-trial live Chaos Mesh run (`docs/evaluation-live-results.json`) verifies end-to-end fault injection (`AllInjected=True`), recovery, telemetry collection, and zero safety violations without paid model calls; live LLM evaluation is supported via the `OpenAI Live Evaluation` workflow.

## Capabilities

- Pinned OpenTelemetry Demo, Collector, Prometheus, Tempo, Loki, Grafana,
  PostgreSQL 18/pgvector, Python 3.12, and FastAPI stack
- Provenance-preserving async telemetry gateway with bounded retries, response
  sizes, concurrency, and read-only Kubernetes access
- Trace-derived service graph and MAD/z-score/EWMA plus Isolation Forest anomaly
  ranking
- Host-only Chaos Mesh controller with 20 pod, stress, network, HTTP, DNS, I/O,
  and clock fault families and isolated ground truth
- Sequential single-agent baseline plus parallel metrics, trace, log, change,
  memory, manager, and adversarial verifier agents
- Structured hypotheses whose positive claims must cite stored evidence UUIDs
- Deterministic anomaly/temporal/graph/log/change/memory causal scoring
- PostgreSQL/pgvector incident memory; historical matches are typed priors and
  cannot prove current facts
- Optional OpenAI Responses API strict-schema synthesis with a deterministic
  offline provider as the default
- Responsive operator console with hypotheses, graph, evidence, timeline,
  agent trace, and remediation views
- Independent remediation policy, explicit named approval, atomic execution
  claims, and a single exact stateless-pod restart as the only executable action
- Reproducible 100-case evaluation with five methods, seven ablations, accuracy,
  evidence, latency, resource, cost, and safety metrics

## Quick start

Prerequisites are Git, Python 3.12, Docker Desktop, and Docker Compose 2.30+.
Allocate at least 8 GB of memory for Kubernetes mode.

```bash
make bootstrap
make check
make up
make gateway-smoke
make topology-smoke
make anomaly-smoke
make benchmark
```

`make up` builds RootLens, waits for observability, applies every migration, and
runs readiness checks. Defaults require no model key and keep remediation
execution disabled.

| Component | URL |
| --- | --- |
| RootLens console | <http://localhost:8000/dashboard> |
| RootLens API / OpenAPI | <http://localhost:8000/docs> |
| OpenTelemetry Demo | <http://localhost:8080> |
| Prometheus | <http://localhost:9090> |
| Tempo | <http://localhost:3200> |
| Loki | <http://localhost:3100> |
| Grafana | <http://localhost:3001> |
| PostgreSQL | `localhost:5433` |

Stop services without deleting data with `make down`.

## Kubernetes fault environment

```bash
make k8s-up
make chaos-validate
make chaos-smoke
```

The demo is exposed at <http://localhost:18080>. `chaos-validate` sends all 20
manifests through Kubernetes server-side validation. `chaos-smoke` runs one
real, 10-second disposable pod kill and verifies the protected lifecycle.

## Documentation

- [Architecture and trust boundaries](docs/architecture.md)
- [Local development](docs/local-development.md)
- [Telemetry gateway](docs/telemetry-gateway.md)
- [Service graph](docs/service-graph.md)
- [Fault injection](docs/fault-injection.md)
- [Anomaly detection](docs/anomaly-detection.md)
- [Incident agents and evidence](docs/investigation.md)
- [Remediation safety](docs/remediation.md)
- [Evaluation methodology](docs/evaluation.md)
- [AWS Free Tier deployment](docs/aws-free-tier-deployment.md)
- [OCI Always Free deployment](docs/oci-free-tier-deployment.md)
- [Production deployment and security](docs/production-deployment.md)
- [Security policy](SECURITY.md)
- [Changelog](CHANGELOG.md)

RootLens is an operational-assistance system. Level 2/3 actions remain
recommendations; operators are responsible for production changes.
