const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";

class ApiService {
  getAuthHeaders(token) {
    const headers = {
      "Content-Type": "application/json",
    };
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

  async getWalletMessage(address) {
    return this.request(`/api/auth/wallet-message/${address}`);
  }

  async walletLogin({ address, signature, message }) {
    return this.request(`/api/auth/wallet-login`, {
      method: "POST",
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ address, signature, message }),
    });
  }

  async getUserSLAs(token) {
    return this.request(`/api/sla/list`, {
      method: "GET",
      headers: this.getAuthHeaders(token),
    });
  }

  async getSLAHistory(token, slaId) {
    return this.request(`/api/sla/${slaId}/history`, {
      method: "GET",
      headers: this.getAuthHeaders(token),
    });
  }

  async getSLAMetrics(slaAddress) {
    return this.request(`/api/metrics/${slaAddress}`);
  }
}

const apiService = new ApiService();
export default apiService;
