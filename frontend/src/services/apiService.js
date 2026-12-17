const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";

class ApiService {
  getAuthHeaders(token) {
    const headers = { "Content-Type": "application/json" };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }

  async request(path, options = {}) {
    const response = await fetch(`${API_BASE_URL}${path}`, options);
    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      const message = payload.details
        ? `${payload.error || `Request failed: ${response.status}`} (${payload.details})`
        : payload.error || `Request failed: ${response.status}`;
      throw new Error(message);
    }

    return payload;
  }

  // Authentication
  getWalletMessage(address) {
    return this.request(`/api/auth/wallet-message/${address}`);
  }

  walletLogin({ address, signature, message }) {
    return this.request("/api/auth/wallet-login", {
      method: "POST",
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ address, signature, message }),
    });
  }

  // SLAs
  getUserSLAs(token) {
    return this.request("/api/sla/list", {
      headers: this.getAuthHeaders(token),
    });
  }

  getAllSLAs(token) {
    return this.request("/api/sla/list-all", {
      headers: this.getAuthHeaders(token),
    });
  }

  getSLA(token, slaId) {
    return this.request(`/api/sla/${slaId}`, {
      headers: this.getAuthHeaders(token),
    });
  }

  getSLAHistory(token, slaId) {
    return this.request(`/api/sla/${slaId}/history`, {
      headers: this.getAuthHeaders(token),
    });
  }

  getSettlement(token, slaId) {
    return this.request(`/api/sla/${slaId}/settlement`, {
      headers: this.getAuthHeaders(token),
    });
  }

  checkDeadline(token, slaId) {
    return this.request(`/api/sla/${slaId}/check-deadline`, {
      method: "POST",
      headers: this.getAuthHeaders(token),
    });
  }

  checkBreach(token, slaId) {
    return this.request(`/api/sla/${slaId}/check-breach`, {
      method: "POST",
      headers: this.getAuthHeaders(token),
    });
  }

  adminSettle(token, slaId, decision) {
    return this.request(`/api/sla/${slaId}/admin-settle`, {
      method: "POST",
      headers: this.getAuthHeaders(token),
      body: JSON.stringify({ decision }),
    });
  }

  deleteSLA(token, slaId) {
    return this.request(`/api/sla/${slaId}`, {
      method: "DELETE",
      headers: this.getAuthHeaders(token),
    });
  }

  resolveSLAAddress(token, recordId, transactionHash) {
    return this.request("/api/sla/resolve-address", {
      method: "POST",
      headers: this.getAuthHeaders(token),
      body: JSON.stringify({ recordId, transactionHash }),
    });
  }

  recordEvent(token, payload) {
    return this.request("/api/sla/events", {
      method: "POST",
      headers: this.getAuthHeaders(token),
      body: JSON.stringify(payload),
    });
  }

  // Metrics
  getSLAMetrics(slaAddress, limit = 100) {
    return this.request(`/api/metrics/${slaAddress}?limit=${limit}`);
  }

  // Oracle
  getOracleBalance(token) {
    return this.request("/api/oracle/balance", {
      headers: this.getAuthHeaders(token),
    });
  }

  // Health
  getHealth() {
    return this.request("/health");
  }
}

const apiService = new ApiService();
export default apiService;
