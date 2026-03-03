"""Credential management for NSX MCP server - Docker/Environment version."""

import os
from typing import Optional, NamedTuple


class NSXCredentials(NamedTuple):
    """NSX Manager credentials."""
    hostname: str
    username: str
    password: str
    insecure: bool = True


def get_nsx_credentials() -> Optional[NSXCredentials]:
    """Get NSX Manager credentials from environment variables."""
    host = os.environ.get('NSX_HOST')
    user = os.environ.get('NSX_USER')
    password = os.environ.get('NSX_PASSWORD')
    insecure = os.environ.get('NSX_INSECURE', 'True').lower() in ('true', '1', 't')

    if host and user and password:
        return NSXCredentials(
            hostname=host,
            username=user,
            password=password,
            insecure=insecure,
        )

    return None
