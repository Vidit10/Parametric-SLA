export const STATUS_LABELS = {
  0: "CREATED",
  1: "FUNDED",
  2: "ACTIVE",
  3: "BREACHED",
  4: "SUCCESS",
  5: "DISPUTED",
  6: "RESOLVED",
  7: "DECLINED",
};

export const TERMINAL_STATUSES = ["BREACHED", "SUCCESS", "RESOLVED", "DECLINED"];

export const formatAddress = (address) => {
  if (!address) return "";
  return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
};

export const formatEther = (wei) => {
  if (!wei) return "0";
  return (Number(wei) / 1e18).toFixed(4);
};

export const getStatusLabel = (statusCode) => {
  return STATUS_LABELS[Number(statusCode)] || "UNKNOWN";
};

export const getStatusColor = (status) => {
  const colors = {
    CREATED: "default",
    FUNDED: "info",
    ACTIVE: "success",
    BREACHED: "error",
    SUCCESS: "success",
    DISPUTED: "warning",
    RESOLVED: "warning",
    DECLINED: "warning",
  };
  return colors[(status || "").toUpperCase()] || "default";
};

export const isTerminalStatus = (status) => {
  return TERMINAL_STATUSES.includes((status || "").toUpperCase());
};

export const formatDuration = (seconds) => {
  const total = Number(seconds) || 0;
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

export const formatDateTime = (value) => {
  if (!value) return "N/A";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "N/A" : date.toLocaleString();
};
