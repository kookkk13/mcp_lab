"""NSX MCP Server - Main server implementation."""

import json
import os

from mcp.server.fastmcp import FastMCP

from .nsx_client import NSXClient

# Initialize MCP server
mcp = FastMCP("NSX MCP Server")


def _handle_error(e: Exception, operation: str) -> str:
    """Handle errors consistently across all tools."""
    msg = str(e)
    if "credentials not configured" in msg.lower():
        return (
            f"NSX credentials not configured for {operation}. "
            "Set NSX_HOST, NSX_USER, NSX_PASSWORD environment variables."
        )
    if "timeout" in msg.lower() or "connection" in msg.lower():
        return f"Connection failed for {operation}. Check network connectivity and NSX_HOST."
    return f"Error in {operation}: {msg}"


def _fmt_results(items: list, title: str, key_field: str, detail_fn) -> str:
    """Format a list of API result items into readable text."""
    if not items:
        return f"No {title} found"
    result = f"Found {len(items)} {title}:\n\n"
    for item in items:
        result += detail_fn(item)
    return result.strip()


# ──────────────────────────────────────────────────────────
# Networking / Routing Tools (20)
# ──────────────────────────────────────────────────────────

@mcp.tool()
def list_transport_zones() -> str:
    """List all transport zones.

    Returns transport zone ID, display name, transport type, and host switch name.
    """
    client = NSXClient()
    try:
        data = client.get("transport-zones")
        items = data.get("results", [])
        if not items:
            return "No transport zones found"
        result = f"Found {len(items)} transport zones:\n\n"
        for tz in items:
            result += f"- {tz.get('display_name', 'N/A')} (ID: {tz.get('id')})\n"
            result += f"  Transport Type: {tz.get('transport_type', 'N/A')}\n"
            result += f"  Host Switch Name: {tz.get('host_switch_name', 'N/A')}\n\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, "listing transport zones")
    finally:
        client.close()


@mcp.tool()
def get_transport_zone(zone_id: str) -> str:
    """Get detailed information about a transport zone.

    Args:
        zone_id: Transport zone ID
    """
    client = NSXClient()
    try:
        tz = client.get(f"transport-zones/{zone_id}")
        result = f"Transport Zone: {tz.get('display_name', 'N/A')}\n"
        result += f"ID: {tz.get('id')}\n"
        result += f"Transport Type: {tz.get('transport_type', 'N/A')}\n"
        result += f"Host Switch Name: {tz.get('host_switch_name', 'N/A')}\n"
        result += f"Description: {tz.get('description', '')}\n"
        result += f"Resource Type: {tz.get('resource_type', 'N/A')}\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"getting transport zone {zone_id}")
    finally:
        client.close()


@mcp.tool()
def get_transport_zone_status(zone_id: str) -> str:
    """Get the status of a transport zone.

    Args:
        zone_id: Transport zone ID
    """
    client = NSXClient()
    try:
        data = client.get(f"transport-zones/{zone_id}/status")
        result = f"Transport Zone Status (ID: {zone_id}):\n"
        result += f"  Status: {data.get('status', 'N/A')}\n"
        result += f"  Num Transport Nodes: {data.get('num_transport_nodes', 'N/A')}\n"
        result += f"  Num Logical Switches: {data.get('num_logical_switches', 'N/A')}\n"
        result += f"  Num Logical Ports: {data.get('num_logical_ports', 'N/A')}\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"getting transport zone {zone_id} status")
    finally:
        client.close()


@mcp.tool()
def list_transport_nodes() -> str:
    """List all transport nodes.

    Returns transport node ID, display name, node deployment info, and resource type.
    """
    client = NSXClient()
    try:
        data = client.get("transport-nodes")
        items = data.get("results", [])
        if not items:
            return "No transport nodes found"
        result = f"Found {len(items)} transport nodes:\n\n"
        for tn in items:
            result += f"- {tn.get('display_name', 'N/A')} (ID: {tn.get('id')})\n"
            result += f"  Resource Type: {tn.get('resource_type', 'N/A')}\n"
            node_info = tn.get('node_deployment_info', {})
            if node_info:
                result += f"  IP: {node_info.get('ip_addresses', ['N/A'])}\n"
            result += "\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, "listing transport nodes")
    finally:
        client.close()


@mcp.tool()
def get_transport_node(node_id: str) -> str:
    """Get detailed information about a transport node.

    Args:
        node_id: Transport node ID
    """
    client = NSXClient()
    try:
        tn = client.get(f"transport-nodes/{node_id}")
        result = f"Transport Node: {tn.get('display_name', 'N/A')}\n"
        result += f"ID: {tn.get('id')}\n"
        result += f"Resource Type: {tn.get('resource_type', 'N/A')}\n"
        result += f"Description: {tn.get('description', '')}\n"
        node_info = tn.get('node_deployment_info', {})
        if node_info:
            result += f"IP Addresses: {node_info.get('ip_addresses', [])}\n"
            result += f"OS Type: {node_info.get('os_type', 'N/A')}\n"
        host_switches = tn.get('host_switch_spec', {}).get('host_switches', [])
        if host_switches:
            result += f"Host Switches: {len(host_switches)}\n"
            for hs in host_switches:
                result += f"  - {hs.get('host_switch_name', 'N/A')}\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"getting transport node {node_id}")
    finally:
        client.close()


@mcp.tool()
def get_transport_node_status(node_id: str) -> str:
    """Get the status of a transport node.

    Args:
        node_id: Transport node ID
    """
    client = NSXClient()
    try:
        data = client.get(f"transport-nodes/{node_id}/status")
        result = f"Transport Node Status (ID: {node_id}):\n"
        result += f"  Status: {data.get('status', 'N/A')}\n"
        result += f"  Control Connection Status: {data.get('control_connection_status', 'N/A')}\n"
        result += f"  PNIC Status: {data.get('pnic_status', 'N/A')}\n"
        result += f"  Mgmt Connection Status: {data.get('mgmt_connection_status', 'N/A')}\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"getting transport node {node_id} status")
    finally:
        client.close()


@mcp.tool()
def list_transport_node_interfaces(node_id: str) -> str:
    """List network interfaces of a transport node.

    Args:
        node_id: Transport node ID
    """
    client = NSXClient()
    try:
        data = client.get(f"transport-nodes/{node_id}/network/interfaces")
        items = data.get("results", [])
        if not items:
            return f"No network interfaces found for transport node {node_id}"
        result = f"Found {len(items)} interfaces for transport node {node_id}:\n\n"
        for iface in items:
            result += f"- {iface.get('interface_id', 'N/A')}\n"
            result += f"  Admin Status: {iface.get('admin_status', 'N/A')}\n"
            result += f"  Link Status: {iface.get('link_status', 'N/A')}\n"
            result += f"  MTU: {iface.get('mtu', 'N/A')}\n"
            addrs = iface.get('ip_addresses', [])
            if addrs:
                result += f"  IP Addresses: {addrs}\n"
            result += "\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"listing interfaces for transport node {node_id}")
    finally:
        client.close()


@mcp.tool()
def list_edge_clusters() -> str:
    """List all edge clusters.

    Returns edge cluster ID, display name, member count, and deployment type.
    """
    client = NSXClient()
    try:
        data = client.get("edge-clusters")
        items = data.get("results", [])
        if not items:
            return "No edge clusters found"
        result = f"Found {len(items)} edge clusters:\n\n"
        for ec in items:
            members = ec.get("members", [])
            result += f"- {ec.get('display_name', 'N/A')} (ID: {ec.get('id')})\n"
            result += f"  Members: {len(members)}\n"
            result += f"  Deployment Type: {ec.get('deployment_type', 'N/A')}\n\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, "listing edge clusters")
    finally:
        client.close()


@mcp.tool()
def get_edge_cluster(edge_cluster_id: str) -> str:
    """Get detailed information about an edge cluster.

    Args:
        edge_cluster_id: Edge cluster ID
    """
    client = NSXClient()
    try:
        ec = client.get(f"edge-clusters/{edge_cluster_id}")
        result = f"Edge Cluster: {ec.get('display_name', 'N/A')}\n"
        result += f"ID: {ec.get('id')}\n"
        result += f"Description: {ec.get('description', '')}\n"
        result += f"Deployment Type: {ec.get('deployment_type', 'N/A')}\n"
        members = ec.get("members", [])
        result += f"Members ({len(members)}):\n"
        for m in members:
            result += f"  - Transport Node ID: {m.get('transport_node_id', 'N/A')}\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"getting edge cluster {edge_cluster_id}")
    finally:
        client.close()


@mcp.tool()
def get_edge_cluster_status(edge_cluster_id: str) -> str:
    """Get the status of an edge cluster.

    Args:
        edge_cluster_id: Edge cluster ID
    """
    client = NSXClient()
    try:
        data = client.get(f"edge-clusters/{edge_cluster_id}/status")
        result = f"Edge Cluster Status (ID: {edge_cluster_id}):\n"
        result += f"  Status: {data.get('edge_cluster_status', 'N/A')}\n"
        member_status = data.get("member_status", [])
        for ms in member_status:
            result += f"  Member {ms.get('member_index', '?')}: {ms.get('status', 'N/A')}\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"getting edge cluster {edge_cluster_id} status")
    finally:
        client.close()


@mcp.tool()
def list_logical_switches() -> str:
    """List all logical switches.

    Returns logical switch ID, display name, admin state, VLAN, and transport zone ID.
    """
    client = NSXClient()
    try:
        data = client.get("logical-switches")
        items = data.get("results", [])
        if not items:
            return "No logical switches found"
        result = f"Found {len(items)} logical switches:\n\n"
        for ls in items:
            result += f"- {ls.get('display_name', 'N/A')} (ID: {ls.get('id')})\n"
            result += f"  Admin State: {ls.get('admin_state', 'N/A')}\n"
            result += f"  VLAN: {ls.get('vlan', 'N/A')}\n"
            result += f"  Transport Zone ID: {ls.get('transport_zone_id', 'N/A')}\n\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, "listing logical switches")
    finally:
        client.close()


@mcp.tool()
def get_logical_switch(lswitch_id: str) -> str:
    """Get detailed information about a logical switch.

    Args:
        lswitch_id: Logical switch ID
    """
    client = NSXClient()
    try:
        ls = client.get(f"logical-switches/{lswitch_id}")
        result = f"Logical Switch: {ls.get('display_name', 'N/A')}\n"
        result += f"ID: {ls.get('id')}\n"
        result += f"Admin State: {ls.get('admin_state', 'N/A')}\n"
        result += f"Replication Mode: {ls.get('replication_mode', 'N/A')}\n"
        result += f"VLAN: {ls.get('vlan', 'N/A')}\n"
        result += f"Transport Zone ID: {ls.get('transport_zone_id', 'N/A')}\n"
        result += f"Description: {ls.get('description', '')}\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"getting logical switch {lswitch_id}")
    finally:
        client.close()


@mcp.tool()
def list_logical_routers() -> str:
    """List all logical routers.

    Returns logical router ID, display name, router type, and high availability mode.
    """
    client = NSXClient()
    try:
        data = client.get("logical-routers")
        items = data.get("results", [])
        if not items:
            return "No logical routers found"
        result = f"Found {len(items)} logical routers:\n\n"
        for lr in items:
            result += f"- {lr.get('display_name', 'N/A')} (ID: {lr.get('id')})\n"
            result += f"  Router Type: {lr.get('router_type', 'N/A')}\n"
            result += f"  HA Mode: {lr.get('high_availability_mode', 'N/A')}\n"
            result += f"  Edge Cluster ID: {lr.get('edge_cluster_id', 'N/A')}\n\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, "listing logical routers")
    finally:
        client.close()


@mcp.tool()
def get_logical_router(logical_router_id: str) -> str:
    """Get detailed information about a logical router.

    Args:
        logical_router_id: Logical router ID
    """
    client = NSXClient()
    try:
        lr = client.get(f"logical-routers/{logical_router_id}")
        result = f"Logical Router: {lr.get('display_name', 'N/A')}\n"
        result += f"ID: {lr.get('id')}\n"
        result += f"Router Type: {lr.get('router_type', 'N/A')}\n"
        result += f"HA Mode: {lr.get('high_availability_mode', 'N/A')}\n"
        result += f"Edge Cluster ID: {lr.get('edge_cluster_id', 'N/A')}\n"
        result += f"Description: {lr.get('description', '')}\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"getting logical router {logical_router_id}")
    finally:
        client.close()


@mcp.tool()
def get_logical_router_routing_table(logical_router_id: str, transport_node_id: str = None) -> str:
    """Get the routing table of a logical router.

    Args:
        logical_router_id: Logical router ID
        transport_node_id: Transport node ID (required by NSX API for routing table query)
    """
    client = NSXClient()
    try:
        params = {}
        if transport_node_id:
            params["transport_node_id"] = transport_node_id
        data = client.get(
            f"logical-routers/{logical_router_id}/routing/route-table", params=params,
        )
        routes = data.get("results", [])
        if not routes:
            return f"No routes found for logical router {logical_router_id}"
        result = f"Routing Table for {logical_router_id}:\n\n"
        for r in routes:
            result += f"- Network: {r.get('network', 'N/A')}\n"
            result += f"  Next Hop: {r.get('next_hop', 'N/A')}\n"
            result += f"  Route Type: {r.get('route_type', 'N/A')}\n"
            result += f"  Interface: {r.get('logical_router_port_id', 'N/A')}\n\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"getting routing table for router {logical_router_id}")
    finally:
        client.close()


@mcp.tool()
def list_logical_ports() -> str:
    """List all logical ports.

    Returns logical port ID, display name, admin state, attachment, and logical switch ID.
    """
    client = NSXClient()
    try:
        data = client.get("logical-ports")
        items = data.get("results", [])
        if not items:
            return "No logical ports found"
        result = f"Found {len(items)} logical ports:\n\n"
        for lp in items:
            result += f"- {lp.get('display_name', 'N/A')} (ID: {lp.get('id')})\n"
            result += f"  Admin State: {lp.get('admin_state', 'N/A')}\n"
            result += f"  Logical Switch ID: {lp.get('logical_switch_id', 'N/A')}\n"
            attachment = lp.get("attachment", {})
            if attachment:
                result += f"  Attachment Type: {attachment.get('attachment_type', 'N/A')}\n"
                result += f"  Attachment ID: {attachment.get('id', 'N/A')}\n"
            result += "\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, "listing logical ports")
    finally:
        client.close()


@mcp.tool()
def get_logical_port(lport_id: str) -> str:
    """Get detailed information about a logical port.

    Args:
        lport_id: Logical port ID
    """
    client = NSXClient()
    try:
        lp = client.get(f"logical-ports/{lport_id}")
        result = f"Logical Port: {lp.get('display_name', 'N/A')}\n"
        result += f"ID: {lp.get('id')}\n"
        result += f"Admin State: {lp.get('admin_state', 'N/A')}\n"
        result += f"Logical Switch ID: {lp.get('logical_switch_id', 'N/A')}\n"
        attachment = lp.get("attachment", {})
        if attachment:
            result += f"Attachment Type: {attachment.get('attachment_type', 'N/A')}\n"
            result += f"Attachment ID: {attachment.get('id', 'N/A')}\n"
        result += f"Description: {lp.get('description', '')}\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"getting logical port {lport_id}")
    finally:
        client.close()


@mcp.tool()
def list_dhcp_servers() -> str:
    """List all DHCP servers.

    Returns DHCP server ID, display name, server IP, and attached logical port.
    """
    client = NSXClient()
    try:
        data = client.policy_get("infra/dhcp-server-configs")
        items = data.get("results", [])
        if not items:
            return "No DHCP servers found"
        result = f"Found {len(items)} DHCP servers:\n\n"
        for ds in items:
            result += f"- {ds.get('display_name', 'N/A')} (ID: {ds.get('id')})\n"
            result += f"  Server Address: {ds.get('server_address', 'N/A')}\n"
            result += f"  Edge Cluster Path: {ds.get('edge_cluster_path', 'N/A')}\n\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, "listing DHCP servers")
    finally:
        client.close()


@mcp.tool()
def get_dhcp_server(server_id: str) -> str:
    """Get detailed information about a DHCP server.

    Args:
        server_id: DHCP server ID
    """
    client = NSXClient()
    try:
        ds = client.policy_get(f"infra/dhcp-server-configs/{server_id}")
        result = f"DHCP Server: {ds.get('display_name', 'N/A')}\n"
        result += f"ID: {ds.get('id')}\n"
        result += f"Server Address: {ds.get('server_address', 'N/A')}\n"
        result += f"Edge Cluster Path: {ds.get('edge_cluster_path', 'N/A')}\n"
        result += f"Description: {ds.get('description', '')}\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"getting DHCP server {server_id}")
    finally:
        client.close()


@mcp.tool()
def list_ip_pools() -> str:
    """List all IP pools.

    Returns IP pool ID, display name, and subnets.
    """
    client = NSXClient()
    try:
        data = client.policy_get("infra/ip-pools")
        items = data.get("results", [])
        if not items:
            return "No IP pools found"
        result = f"Found {len(items)} IP pools:\n\n"
        for pool in items:
            result += f"- {pool.get('display_name', 'N/A')} (ID: {pool.get('id')})\n"
            subnets = pool.get("subnets", [])
            for s in subnets:
                result += f"  CIDR: {s.get('cidr', 'N/A')}\n"
                ranges = s.get("allocation_ranges", [])
                for r in ranges:
                    result += f"    Range: {r.get('start', '')} - {r.get('end', '')}\n"
            result += "\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, "listing IP pools")
    finally:
        client.close()


# ──────────────────────────────────────────────────────────
# Security / Firewall Tools (15)
# ──────────────────────────────────────────────────────────

@mcp.tool()
def list_firewall_sections() -> str:
    """List all firewall sections (DFW).

    Returns section ID, display name, section type, rule count, and stateful flag.
    """
    client = NSXClient()
    try:
        data = client.policy_get("infra/domains/default/security-policies")
        items = data.get("results", [])
        if not items:
            return "No firewall sections found"
        result = f"Found {len(items)} firewall sections:\n\n"
        for s in items:
            result += f"- {s.get('display_name', 'N/A')} (ID: {s.get('id')})\n"
            result += f"  Section Type: {s.get('category', 'N/A')}\n"
            result += f"  Stateful: {s.get('stateful', True)}\n"
            result += f"  Rule Count: {s.get('rule_count', 'N/A')}\n\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, "listing firewall sections")
    finally:
        client.close()


@mcp.tool()
def get_firewall_section(section_id: str) -> str:
    """Get detailed information about a firewall section.

    Args:
        section_id: Firewall section ID
    """
    client = NSXClient()
    try:
        s = client.policy_get(f"infra/domains/default/security-policies/{section_id}")
        result = f"Firewall Section: {s.get('display_name', 'N/A')}\n"
        result += f"ID: {s.get('id')}\n"
        result += f"Section Type: {s.get('category', 'N/A')}\n"
        result += f"Stateful: {s.get('stateful', True)}\n"
        result += f"Rule Count: {s.get('rule_count', 'N/A')}\n"
        result += f"Description: {s.get('description', '')}\n"
        scope = s.get("scope", [])
        if scope:
            result += f"Scope: {scope}\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"getting firewall section {section_id}")
    finally:
        client.close()


@mcp.tool()
def list_firewall_rules(section_id: str) -> str:
    """List all rules in a firewall section.

    Args:
        section_id: Firewall section ID
    """
    client = NSXClient()
    try:
        data = client.policy_get(f"infra/domains/default/security-policies/{section_id}/rules")
        items = data.get("results", [])
        if not items:
            return f"No firewall rules found in section {section_id}"
        result = f"Found {len(items)} rules in section {section_id}:\n\n"
        for r in items:
            result += f"- {r.get('display_name', 'N/A')} (ID: {r.get('id')})\n"
            result += f"  Action: {r.get('action', 'N/A')}\n"
            result += f"  Direction: {r.get('direction', 'N/A')}\n"
            result += f"  IP Protocol: {r.get('ip_protocol', 'N/A')}\n"
            result += f"  Disabled: {r.get('disabled', False)}\n"
            result += f"  Logged: {r.get('logged', False)}\n"
            srcs = r.get("source_groups", [])
            if srcs and srcs != ["ANY"]:
                result += f"  Sources: {srcs}\n"
            dsts = r.get("destination_groups", [])
            if dsts and dsts != ["ANY"]:
                result += f"  Destinations: {dsts}\n"
            services = r.get("services", [])
            if services and services != ["ANY"]:
                result += f"  Services: {services}\n"
            result += "\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"listing rules in section {section_id}")
    finally:
        client.close()


@mcp.tool()
def get_firewall_rule(section_id: str, rule_id: str) -> str:
    """Get detailed information about a firewall rule.

    Args:
        section_id: Firewall section ID
        rule_id: Firewall rule ID
    """
    client = NSXClient()
    try:
        r = client.policy_get(f"infra/domains/default/security-policies/{section_id}/rules/{rule_id}")
        result = f"Firewall Rule: {r.get('display_name', 'N/A')}\n"
        result += f"ID: {r.get('id')}\n"
        result += f"Section ID: {section_id}\n"
        result += f"Action: {r.get('action', 'N/A')}\n"
        result += f"Direction: {r.get('direction', 'N/A')}\n"
        result += f"IP Protocol: {r.get('ip_protocol', 'N/A')}\n"
        result += f"Disabled: {r.get('disabled', False)}\n"
        result += f"Logged: {r.get('logged', False)}\n"
        result += f"Description: {r.get('description', '')}\n"
        srcs = r.get("source_groups", [])
        if srcs and srcs != ["ANY"]:
            result += f"Sources: {srcs}\n"
        dsts = r.get("destination_groups", [])
        if dsts and dsts != ["ANY"]:
            result += f"Destinations: {dsts}\n"
        services = r.get("services", [])
        if services and services != ["ANY"]:
            result += f"Services: {services}\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"getting firewall rule {rule_id}")
    finally:
        client.close()


@mcp.tool()
def create_firewall_section(
    display_name: str,
    section_type: str = "LAYER3",
    stateful: bool = True,
    description: str = "",
    confirm: bool = False,
) -> str:
    """Create a new firewall section. REQUIRES CONFIRMATION.

    Args:
        display_name: Name for the new section
        section_type: Section type (LAYER2 or LAYER3, default: LAYER3)
        stateful: Whether the section is stateful (default: True)
        description: Optional description
        confirm: Must be True to proceed
    """
    if not confirm:
        return (
            f"Create firewall section:\n"
            f"  Name: {display_name}\n"
            f"  Type: {section_type}\n"
            f"  Stateful: {stateful}\n"
            f"  Description: {description}\n\n"
            f"To proceed, call again with confirm=True"
        )
    client = NSXClient()
    try:
        import uuid
        section_id = str(uuid.uuid4())
        payload = {
            "display_name": display_name,
            "category": section_type,
            "stateful": stateful,
            "description": description,
            "id": section_id,
        }
        result_data = client.put(f"infra/domains/default/security-policies/{section_id}", payload, policy=True)
        if not result_data:
            result_data = {"display_name": display_name, "id": section_id}
        return f"Firewall section created: {result_data.get('display_name')} (ID: {result_data.get('id')})"
    except Exception as e:
        return _handle_error(e, "creating firewall section")
    finally:
        client.close()


@mcp.tool()
def create_firewall_rule(
    section_id: str,
    display_name: str,
    action: str = "ALLOW",
    direction: str = "IN_OUT",
    ip_protocol: str = "IPV4_IPV6",
    sources: str = "",
    destinations: str = "",
    description: str = "",
    confirm: bool = False,
) -> str:
    """Create a new firewall rule in a section. REQUIRES CONFIRMATION.

    Args:
        section_id: Firewall section ID
        display_name: Name for the new rule
        action: Rule action (ALLOW, DROP, REJECT). Default: ALLOW
        direction: Traffic direction (IN, OUT, IN_OUT). Default: IN_OUT
        ip_protocol: IP protocol (IPV4, IPV6, IPV4_IPV6). Default: IPV4_IPV6
        sources: Comma-separated source group/IP-set IDs (optional)
        destinations: Comma-separated destination group/IP-set IDs (optional)
        description: Optional description
        confirm: Must be True to proceed
    """
    if not confirm:
        return (
            f"Create firewall rule in section {section_id}:\n"
            f"  Name: {display_name}\n"
            f"  Action: {action}\n"
            f"  Direction: {direction}\n"
            f"  IP Protocol: {ip_protocol}\n"
            f"  Sources: {sources or '(any)'}\n"
            f"  Destinations: {destinations or '(any)'}\n"
            f"  Description: {description}\n\n"
            f"To proceed, call again with confirm=True"
        )
    client = NSXClient()
    try:
        import uuid
        rule_id = str(uuid.uuid4())
        payload = {
            "display_name": display_name,
            "action": action,
            "direction": direction,
            "ip_protocol": ip_protocol,
            "description": description,
            "id": rule_id,
            "source_groups": ["ANY"],
            "destination_groups": ["ANY"],
            "services": ["ANY"],
        }
        if sources:
            payload["source_groups"] = [s.strip() for s in sources.split(",")]
        if destinations:
            payload["destination_groups"] = [d.strip() for d in destinations.split(",")]
        result_data = client.put(
            f"infra/domains/default/security-policies/{section_id}/rules/{rule_id}",
            payload, policy=True,
        )
        if not result_data:
            result_data = {"display_name": display_name, "id": rule_id}
        return f"Firewall rule created: {result_data.get('display_name')} (ID: {result_data.get('id')})"
    except Exception as e:
        return _handle_error(e, "creating firewall rule")
    finally:
        client.close()


@mcp.tool()
def update_firewall_rule(
    section_id: str,
    rule_id: str,
    display_name: str = None,
    action: str = None,
    direction: str = None,
    disabled: bool = None,
    logged: bool = None,
    description: str = None,
    confirm: bool = False,
) -> str:
    """Update an existing firewall rule. REQUIRES CONFIRMATION.

    Args:
        section_id: Firewall section ID
        rule_id: Firewall rule ID
        display_name: New name (optional)
        action: New action - ALLOW, DROP, REJECT (optional)
        direction: New direction - IN, OUT, IN_OUT (optional)
        disabled: Enable/disable the rule (optional)
        logged: Enable/disable logging (optional)
        description: New description (optional)
        confirm: Must be True to proceed
    """
    if not confirm:
        changes = []
        if display_name is not None:
            changes.append(f"  Name: {display_name}")
        if action is not None:
            changes.append(f"  Action: {action}")
        if direction is not None:
            changes.append(f"  Direction: {direction}")
        if disabled is not None:
            changes.append(f"  Disabled: {disabled}")
        if logged is not None:
            changes.append(f"  Logged: {logged}")
        if description is not None:
            changes.append(f"  Description: {description}")
        return (
            f"Update firewall rule {rule_id} in section {section_id}:\n"
            + "\n".join(changes)
            + "\n\nTo proceed, call again with confirm=True"
        )
    client = NSXClient()
    try:
        existing = client.policy_get(f"infra/domains/default/security-policies/{section_id}/rules/{rule_id}")
        if display_name is not None:
            existing["display_name"] = display_name
        if action is not None:
            existing["action"] = action
        if direction is not None:
            existing["direction"] = direction
        if disabled is not None:
            existing["disabled"] = disabled
        if logged is not None:
            existing["logged"] = logged
        if description is not None:
            existing["description"] = description
        result_data = client.put(
            f"infra/domains/default/security-policies/{section_id}/rules/{rule_id}",
            existing, policy=True,
        )
        if not result_data:
            result_data = existing
        return f"Firewall rule updated: {result_data.get('display_name')} (ID: {result_data.get('id')})"
    except Exception as e:
        return _handle_error(e, f"updating firewall rule {rule_id}")
    finally:
        client.close()


@mcp.tool()
def delete_firewall_rule(section_id: str, rule_id: str, confirm: bool = False) -> str:
    """Delete a firewall rule. REQUIRES CONFIRMATION.

    Args:
        section_id: Firewall section ID
        rule_id: Firewall rule ID to delete
        confirm: Must be True to proceed with deletion
    """
    if not confirm:
        return (
            f"DESTRUCTIVE OPERATION: Delete firewall rule {rule_id} from section {section_id}\n\n"
            f"This operation cannot be undone!\n\n"
            f"To proceed, call again with confirm=True"
        )
    client = NSXClient()
    try:
        client.delete(f"infra/domains/default/security-policies/{section_id}/rules/{rule_id}", policy=True)
        return f"Firewall rule {rule_id} deleted from section {section_id}"
    except Exception as e:
        return _handle_error(e, f"deleting firewall rule {rule_id}")
    finally:
        client.close()


@mcp.tool()
def get_firewall_status() -> str:
    """Get the overall distributed firewall status.

    Returns global firewall enablement status and section-level status.
    """
    client = NSXClient()
    try:
        data = client.policy_get("infra/settings/firewall/security")
        result = "Distributed Firewall Status:\n"
        result += f"  Resource Type: {data.get('resource_type', 'N/A')}\n"
        result += f"  IDFW Enabled: {data.get('idfw_enabled', False)}\n"
        result += f"  Display Name: {data.get('display_name', 'N/A')}\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, "getting firewall status")
    finally:
        client.close()


@mcp.tool()
def list_ns_groups() -> str:
    """List all NS Groups (security groups).

    Returns NS group ID, display name, member count, and resource type.
    """
    client = NSXClient()
    try:
        data = client.policy_get("infra/domains/default/groups")
        items = data.get("results", [])
        if not items:
            return "No NS groups found"
        result = f"Found {len(items)} NS groups:\n\n"
        for g in items:
            result += f"- {g.get('display_name', 'N/A')} (ID: {g.get('id')})\n"
            expressions = g.get("expression", [])
            result += f"  Expression Count: {len(expressions)}\n"
            result += f"  Resource Type: {g.get('resource_type', 'N/A')}\n\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, "listing NS groups")
    finally:
        client.close()


@mcp.tool()
def get_ns_group(ns_group_id: str) -> str:
    """Get detailed information about an NS Group.

    Args:
        ns_group_id: NS Group ID
    """
    client = NSXClient()
    try:
        g = client.policy_get(f"infra/domains/default/groups/{ns_group_id}")
        result = f"NS Group: {g.get('display_name', 'N/A')}\n"
        result += f"ID: {g.get('id')}\n"
        result += f"Description: {g.get('description', '')}\n"
        result += f"Resource Type: {g.get('resource_type', 'N/A')}\n"
        expressions = g.get("expression", [])
        if expressions:
            result += f"Expressions ({len(expressions)}):\n"
            for e in expressions:
                result += f"  - Type: {e.get('resource_type', 'N/A')}, Value: {e.get('value', e.get('ip_addresses', 'N/A'))}\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"getting NS group {ns_group_id}")
    finally:
        client.close()


@mcp.tool()
def list_ip_sets() -> str:
    """List all IP Sets.

    Returns IP set ID, display name, and IP addresses.
    """
    client = NSXClient()
    try:
        data = client.policy_get("search", params={"query": "resource_type:IPSet"})
        items = data.get("results", [])
        if not items:
            return "No IP sets found"
        result = f"Found {len(items)} IP sets:\n\n"
        for ipset in items:
            result += f"- {ipset.get('display_name', 'N/A')} (ID: {ipset.get('id')})\n"
            ips = ipset.get("ip_addresses", [])
            if ips:
                result += f"  IPs: {', '.join(ips[:10])}"
                if len(ips) > 10:
                    result += f" ... (+{len(ips) - 10} more)"
                result += "\n"
            result += "\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, "listing IP sets")
    finally:
        client.close()


@mcp.tool()
def get_ip_set(ip_set_id: str) -> str:
    """Get detailed information about an IP Set.

    Args:
        ip_set_id: IP Set ID
    """
    client = NSXClient()
    try:
        ipset = client.policy_get(f"infra/ip-sets/{ip_set_id}")
        result = f"IP Set: {ipset.get('display_name', 'N/A')}\n"
        result += f"ID: {ipset.get('id')}\n"
        result += f"Description: {ipset.get('description', '')}\n"
        ips = ipset.get("ip_addresses", [])
        result += f"IP Addresses ({len(ips)}):\n"
        for ip in ips:
            result += f"  - {ip}\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"getting IP set {ip_set_id}")
    finally:
        client.close()


@mcp.tool()
def list_ipsec_sessions() -> str:
    """List all IPSec VPN sessions.

    Returns session ID, display name, peer address, and enabled status.
    """
    client = NSXClient()
    try:
        data = client.policy_get("infra/ipsec-vpn-tunnel-profiles")
        items = data.get("results", [])
        if not items:
            return "No IPSec VPN sessions found"
        result = f"Found {len(items)} IPSec VPN tunnel profiles:\n\n"
        for s in items:
            result += f"- {s.get('display_name', 'N/A')} (ID: {s.get('id')})\n"
            result += f"  Resource Type: {s.get('resource_type', 'N/A')}\n"
            result += f"  Description: {s.get('description', '')}\n\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, "listing IPSec VPN sessions")
    finally:
        client.close()


@mcp.tool()
def get_ipsec_session(session_id: str) -> str:
    """Get detailed information about an IPSec VPN session.

    Args:
        session_id: IPSec VPN session ID
    """
    client = NSXClient()
    try:
        s = client.policy_get(f"infra/ipsec-vpn-tunnel-profiles/{session_id}")
        result = f"IPSec VPN Tunnel Profile: {s.get('display_name', 'N/A')}\n"
        result += f"ID: {s.get('id')}\n"
        result += f"Resource Type: {s.get('resource_type', 'N/A')}\n"
        result += f"Description: {s.get('description', '')}\n"
        return result.strip()
    except Exception as e:
        return _handle_error(e, f"getting IPSec VPN session {session_id}")
    finally:
        client.close()


# ──────────────────────────────────────────────────────────
# Main entry point
# ──────────────────────────────────────────────────────────

def main() -> None:
    """Main entry point for the NSX MCP server."""
    from dotenv import load_dotenv

    load_dotenv()

    mcp.settings.host = os.getenv("SERVER_HOST", "0.0.0.0")
    mcp.settings.port = int(os.getenv("SERVER_PORT", "8001"))
    mcp.settings.stateless_http = True

    mcp.run(transport="streamable-http")


# Export the Starlette/FastAPI app for testing and external use
app = mcp.streamable_http_app()


if __name__ == "__main__":
    main()
