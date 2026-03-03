"""NSX MCP dashboard API for frontend apps."""

from __future__ import annotations

import asyncio
import os
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from dotenv import load_dotenv

from .nsx_client import NSXClient

PROJECT_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(PROJECT_ROOT / ".env")

app = FastAPI(
    title="NSX Dashboard API",
    description="API adapter powered by NSX Manager REST API",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _get_client() -> NSXClient:
    return NSXClient()


def _safe_list(data: dict[str, Any], key: str = "results") -> list[dict[str, Any]]:
    return data.get(key, []) if isinstance(data, dict) else []


def _is_not_found_error(error: Exception) -> bool:
    message = str(error)
    return "404" in message and "not found" in message.lower()


# ── Health ────────────────────────────────────────────────────────────

@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


# ── Overview ──────────────────────────────────────────────────────────

@app.get("/api/overview")
async def overview() -> dict[str, Any]:
    client = _get_client()
    try:
        # Management Plane API endpoints
        mp_endpoints = {
            "transport_zones": "transport-zones",
            "transport_nodes": "transport-nodes",
            "edge_clusters": "edge-clusters",
            "logical_switches": "logical-switches",
            "logical_routers": "logical-routers",
            "logical_ports": "logical-ports",
        }
        # Policy API endpoints (NSX 4.x+ / 9.x)
        policy_endpoints = {
            "firewall_sections": "infra/domains/default/security-policies",
            "ns_groups": "infra/domains/default/groups",
            "ip_pools": "infra/ip-pools",
            "dhcp_servers": "infra/dhcp-server-configs",
        }
        counts: dict[str, int] = {}
        for key, endpoint in mp_endpoints.items():
            try:
                data = client.get(endpoint)
                counts[key] = data.get("result_count", len(_safe_list(data)))
            except Exception:
                counts[key] = 0
        for key, endpoint in policy_endpoints.items():
            try:
                data = client.policy_get(endpoint)
                counts[key] = data.get("result_count", len(_safe_list(data)))
            except Exception:
                counts[key] = 0
        # ip_sets and ipsec_sessions: set 0 (not available as separate objects in Policy API)
        counts.setdefault("ip_sets", 0)
        counts.setdefault("ipsec_sessions", 0)

        # Firewall status via Policy API
        firewall_status = "UNKNOWN"
        try:
            fw = client.policy_get("infra/settings/firewall/security")
            firewall_status = "ENABLED" if fw.get("resource_type") else "UNKNOWN"
        except Exception:
            pass

        return {**counts, "firewall_status": firewall_status}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


# ── Transport Zones ──────────────────────────────────────────────────

@app.get("/api/transport-zones")
async def list_transport_zones() -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.get("transport-zones")
        items = [
            {
                "id": tz.get("id", ""),
                "display_name": tz.get("display_name", ""),
                "transport_type": tz.get("transport_type", ""),
                "host_switch_name": tz.get("host_switch_name", ""),
                "description": tz.get("description", ""),
            }
            for tz in _safe_list(data)
        ]
        return {"total": len(items), "items": items}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/transport-zones/{zone_id}")
async def get_transport_zone(zone_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.get(f"transport-zones/{zone_id}")
        return {"item": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/transport-zones/{zone_id}/status")
async def get_transport_zone_status(zone_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.get(f"transport-zones/{zone_id}/status")
        return {"item": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


# ── Transport Nodes ──────────────────────────────────────────────────

@app.get("/api/transport-nodes")
async def list_transport_nodes() -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.get("transport-nodes")
        items = [
            {
                "id": tn.get("id", ""),
                "display_name": tn.get("display_name", ""),
                "resource_type": tn.get("resource_type", ""),
                "description": tn.get("description", ""),
            }
            for tn in _safe_list(data)
        ]
        return {"total": len(items), "items": items}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/transport-nodes/{node_id}")
async def get_transport_node(node_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.get(f"transport-nodes/{node_id}")
        return {"item": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/transport-nodes/{node_id}/status")
async def get_transport_node_status(node_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.get(f"transport-nodes/{node_id}/status")
        return {"item": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/transport-nodes/{node_id}/interfaces")
async def list_transport_node_interfaces(node_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.get(f"transport-nodes/{node_id}/network/interfaces")
        items = _safe_list(data)
        return {"total": len(items), "items": items}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


# ── Edge Clusters ────────────────────────────────────────────────────

@app.get("/api/edge-clusters")
async def list_edge_clusters() -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.get("edge-clusters")
        items = [
            {
                "id": ec.get("id", ""),
                "display_name": ec.get("display_name", ""),
                "member_count": len(ec.get("members", [])),
                "deployment_type": ec.get("deployment_type", ""),
                "description": ec.get("description", ""),
            }
            for ec in _safe_list(data)
        ]
        return {"total": len(items), "items": items}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/edge-clusters/{cluster_id}")
async def get_edge_cluster(cluster_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.get(f"edge-clusters/{cluster_id}")
        return {"item": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/edge-clusters/{cluster_id}/status")
async def get_edge_cluster_status(cluster_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.get(f"edge-clusters/{cluster_id}/status")
        return {"item": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


# ── Logical Switches ─────────────────────────────────────────────────

@app.get("/api/logical-switches")
async def list_logical_switches() -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.get("logical-switches")
        items = [
            {
                "id": ls.get("id", ""),
                "display_name": ls.get("display_name", ""),
                "admin_state": ls.get("admin_state", ""),
                "vlan": ls.get("vlan", ""),
                "transport_zone_id": ls.get("transport_zone_id", ""),
                "description": ls.get("description", ""),
            }
            for ls in _safe_list(data)
        ]
        return {"total": len(items), "items": items}
    except Exception as e:
        if _is_not_found_error(e):
            return {"total": 0, "items": []}
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/logical-switches/{switch_id}")
async def get_logical_switch(switch_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.get(f"logical-switches/{switch_id}")
        return {"item": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


# ── Logical Routers ──────────────────────────────────────────────────

@app.get("/api/logical-routers")
async def list_logical_routers() -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.get("logical-routers")
        items = [
            {
                "id": lr.get("id", ""),
                "display_name": lr.get("display_name", ""),
                "router_type": lr.get("router_type", ""),
                "high_availability_mode": lr.get("high_availability_mode", ""),
                "description": lr.get("description", ""),
            }
            for lr in _safe_list(data)
        ]
        return {"total": len(items), "items": items}
    except Exception as e:
        if _is_not_found_error(e):
            return {"total": 0, "items": []}
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/logical-routers/{router_id}")
async def get_logical_router(router_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.get(f"logical-routers/{router_id}")
        return {"item": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/logical-routers/{router_id}/routing-table")
async def get_routing_table(router_id: str, transport_node_id: str = "") -> dict[str, Any]:
    client = _get_client()
    try:
        params = {}
        if transport_node_id:
            params["transport_node_id"] = transport_node_id
        data = client.get(f"logical-routers/{router_id}/routing/routing-table", params=params)
        items = _safe_list(data)
        return {"total": len(items), "items": items}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


# ── Logical Ports ────────────────────────────────────────────────────

@app.get("/api/logical-ports")
async def list_logical_ports() -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.get("logical-ports")
        items = [
            {
                "id": lp.get("id", ""),
                "display_name": lp.get("display_name", ""),
                "admin_state": lp.get("admin_state", ""),
                "attachment_type": (lp.get("attachment") or {}).get("attachment_type", ""),
                "attachment_id": (lp.get("attachment") or {}).get("id", ""),
                "logical_switch_id": lp.get("logical_switch_id", ""),
            }
            for lp in _safe_list(data)
        ]
        return {"total": len(items), "items": items}
    except Exception as e:
        # Some NSX environments do not expose /api/v1/logical-ports.
        if _is_not_found_error(e):
            return {"total": 0, "items": []}
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/logical-ports/{port_id}")
async def get_logical_port(port_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.get(f"logical-ports/{port_id}")
        return {"item": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


# ── Firewall ─────────────────────────────────────────────────────────

@app.get("/api/firewall/status")
async def get_firewall_status() -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.policy_get("infra/settings/firewall/security")
        return {"item": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/firewall/sections")
async def list_firewall_sections() -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.policy_get("infra/domains/default/security-policies")
        items = [
            {
                "id": s.get("id", ""),
                "display_name": s.get("display_name", ""),
                "section_type": s.get("category", ""),
                "rule_count": s.get("rule_count", 0),
                "stateful": s.get("stateful", True),
                "description": s.get("description", ""),
            }
            for s in _safe_list(data)
        ]
        return {"total": len(items), "items": items}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/firewall/sections/{section_id}")
async def get_firewall_section(section_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.policy_get(f"infra/domains/default/security-policies/{section_id}")
        return {"item": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/firewall/sections/{section_id}/rules")
async def list_firewall_rules(section_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.policy_get(f"infra/domains/default/security-policies/{section_id}/rules")
        items = [
            {
                "id": r.get("id", ""),
                "display_name": r.get("display_name", ""),
                "action": r.get("action", ""),
                "direction": r.get("direction", ""),
                "ip_protocol": r.get("ip_protocol", ""),
                "disabled": r.get("disabled", False),
                "logged": r.get("logged", False),
                "sources": [
                    s.get("target_display_name", s.get("target_id", ""))
                    for s in (r.get("source_groups") or [])
                ] if isinstance(r.get("source_groups"), list) and r.get("source_groups") != ["ANY"] else [],
                "destinations": [
                    d.get("target_display_name", d.get("target_id", ""))
                    for d in (r.get("destination_groups") or [])
                ] if isinstance(r.get("destination_groups"), list) and r.get("destination_groups") != ["ANY"] else [],
                "description": r.get("description", ""),
            }
            for r in _safe_list(data)
        ]
        return {"total": len(items), "items": items}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/firewall/sections/{section_id}/rules/{rule_id}")
async def get_firewall_rule(section_id: str, rule_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.policy_get(f"infra/domains/default/security-policies/{section_id}/rules/{rule_id}")
        return {"item": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


# ── NS Groups ────────────────────────────────────────────────────────

@app.get("/api/ns-groups")
async def list_ns_groups() -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.policy_get("infra/domains/default/groups")
        items = [
            {
                "id": g.get("id", ""),
                "display_name": g.get("display_name", ""),
                "member_count": len(g.get("expression", [])),
                "description": g.get("description", ""),
            }
            for g in _safe_list(data)
        ]
        return {"total": len(items), "items": items}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/ns-groups/{group_id}")
async def get_ns_group(group_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.policy_get(f"infra/domains/default/groups/{group_id}")
        return {"item": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


# ── IP Sets ──────────────────────────────────────────────────────────

@app.get("/api/ip-sets")
async def list_ip_sets() -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.policy_get("search", params={"query": "resource_type:IPSet"})
        items = [
            {
                "id": s.get("id", ""),
                "display_name": s.get("display_name", ""),
                "ip_addresses": s.get("ip_addresses", []),
                "description": s.get("description", ""),
            }
            for s in _safe_list(data)
        ]
        return {"total": len(items), "items": items}
    except Exception:
        return {"total": 0, "items": []}
    finally:
        client.close()


@app.get("/api/ip-sets/{set_id}")
async def get_ip_set(set_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.policy_get(f"infra/ip-sets/{set_id}")
        return {"item": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


# ── IP Pools ─────────────────────────────────────────────────────────

@app.get("/api/ip-pools")
async def list_ip_pools() -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.policy_get("infra/ip-pools")
        items = [
            {
                "id": p.get("id", ""),
                "display_name": p.get("display_name", ""),
                "subnets": [
                    s.get("cidr", str(s))
                    for s in (p.get("subnets") or [])
                ],
                "description": p.get("description", ""),
            }
            for p in _safe_list(data)
        ]
        return {"total": len(items), "items": items}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


# ── DHCP Servers ─────────────────────────────────────────────────────

@app.get("/api/dhcp-servers")
async def list_dhcp_servers() -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.policy_get("infra/dhcp-server-configs")
        items = [
            {
                "id": d.get("id", ""),
                "display_name": d.get("display_name", ""),
                "server_ip": d.get("server_address", ""),
                "attached_logical_port_id": d.get("edge_cluster_path", ""),
                "description": d.get("description", ""),
            }
            for d in _safe_list(data)
        ]
        return {"total": len(items), "items": items}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


@app.get("/api/dhcp-servers/{server_id}")
async def get_dhcp_server(server_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.policy_get(f"infra/dhcp-server-configs/{server_id}")
        return {"item": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


# ── IPSec Sessions ───────────────────────────────────────────────────

@app.get("/api/ipsec-sessions")
async def list_ipsec_sessions() -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.policy_get("infra/ipsec-vpn-tunnel-profiles")
        items = [
            {
                "id": s.get("id", ""),
                "display_name": s.get("display_name", ""),
                "peer_address": "",
                "enabled": True,
                "description": s.get("description", ""),
            }
            for s in _safe_list(data)
        ]
        return {"total": len(items), "items": items}
    except Exception:
        return {"total": 0, "items": []}
    finally:
        client.close()


@app.get("/api/ipsec-sessions/{session_id}")
async def get_ipsec_session(session_id: str) -> dict[str, Any]:
    client = _get_client()
    try:
        data = client.policy_get(f"infra/ipsec-vpn-tunnel-profiles/{session_id}")
        return {"item": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    finally:
        client.close()


# ── Entrypoint ───────────────────────────────────────────────────────

def main() -> None:
    host = os.getenv("DASHBOARD_HOST", "0.0.0.0")
    port = int(os.getenv("DASHBOARD_PORT", "8080"))
    uvicorn.run("nsx_mcp_server.dashboard:app", host=host, port=port)


if __name__ == "__main__":
    main()
