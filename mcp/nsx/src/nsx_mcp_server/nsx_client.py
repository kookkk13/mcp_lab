"""NSX Manager REST API client."""

from typing import Any, Dict, Optional

import requests
import urllib3

from .credentials import get_nsx_credentials


class NSXClient:
    """NSX Manager REST API client with Basic Auth."""

    def __init__(self):
        creds = get_nsx_credentials()
        if not creds:
            raise ConnectionError(
                "NSX credentials not configured. "
                "Set NSX_HOST, NSX_USER, NSX_PASSWORD environment variables."
            )

        self.hostname = creds.hostname
        self.base_url = f"https://{self.hostname}/api/v1"
        self.policy_base_url = f"https://{self.hostname}/policy/api/v1"
        self.session = requests.Session()
        self.session.auth = (creds.username, creds.password)
        self.session.headers.update({
            "Content-Type": "application/json",
            "Accept": "application/json",
        })

        if creds.insecure:
            urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
            self.session.verify = False

    def get(self, endpoint: str, params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Make GET request to NSX Manager API (/api/v1)."""
        try:
            response = self.session.get(
                f"{self.base_url}/{endpoint}", params=params, timeout=30,
            )
            response.raise_for_status()
            return response.json() if response.content else {}
        except requests.exceptions.RequestException as e:
            raise ConnectionError(f"GET {endpoint} failed: {e}") from e

    def policy_get(self, endpoint: str, params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Make GET request to NSX Policy API (/policy/api/v1)."""
        try:
            response = self.session.get(
                f"{self.policy_base_url}/{endpoint}", params=params, timeout=30,
            )
            response.raise_for_status()
            return response.json() if response.content else {}
        except requests.exceptions.RequestException as e:
            raise ConnectionError(f"POLICY GET {endpoint} failed: {e}") from e

    def _url(self, endpoint: str, policy: bool = False) -> str:
        base = self.policy_base_url if policy else self.base_url
        return f"{base}/{endpoint}"

    def post(self, endpoint: str, data: Optional[Dict[str, Any]] = None, policy: bool = False) -> Dict[str, Any]:
        """Make POST request to NSX API."""
        try:
            response = self.session.post(
                self._url(endpoint, policy), json=data, timeout=30,
            )
            if not response.ok:
                detail = self._extract_error(response)
                raise ConnectionError(
                    f"POST {endpoint} failed: {response.status_code} {response.reason} — {detail}"
                )
            return response.json() if response.content else {}
        except requests.exceptions.ConnectionError as e:
            raise ConnectionError(f"POST {endpoint} failed: {e}") from e

    def put(self, endpoint: str, data: Optional[Dict[str, Any]] = None, policy: bool = False) -> Dict[str, Any]:
        """Make PUT request to NSX API."""
        try:
            response = self.session.put(
                self._url(endpoint, policy), json=data, timeout=30,
            )
            if not response.ok:
                detail = self._extract_error(response)
                raise ConnectionError(
                    f"PUT {endpoint} failed: {response.status_code} {response.reason} — {detail}"
                )
            return response.json() if response.content else {}
        except requests.exceptions.ConnectionError as e:
            raise ConnectionError(f"PUT {endpoint} failed: {e}") from e

    def delete(self, endpoint: str, policy: bool = False) -> Dict[str, Any]:
        """Make DELETE request to NSX API."""
        try:
            response = self.session.delete(
                self._url(endpoint, policy), timeout=30,
            )
            if not response.ok:
                detail = self._extract_error(response)
                raise ConnectionError(
                    f"DELETE {endpoint} failed: {response.status_code} {response.reason} — {detail}"
                )
            return response.json() if response.content else {}
        except requests.exceptions.ConnectionError as e:
            raise ConnectionError(f"DELETE {endpoint} failed: {e}") from e

    def close(self) -> None:
        """Close the HTTP session."""
        self.session.close()

    @staticmethod
    def _extract_error(response: requests.Response) -> str:
        """Extract error detail from an NSX API error response."""
        try:
            body = response.json()
            if "error_message" in body:
                return body["error_message"]
            if "module_name" in body:
                return f"{body.get('module_name')}: {body.get('error_message', body.get('details', ''))}"
            return response.text[:500]
        except Exception:
            return response.text[:500]
