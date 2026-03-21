export const formatAddress = (address) => {
  if (!address) return "";
  return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
};

export const formatEther = (wei) => {
  if (!wei) return "0";
  const eth = wei / Math.pow(10, 18);
  return eth.toFixed(4);
};

export const getStatusColor = (status) => {
  const colors = {
    CREATED: "warning",
    FUNDED: "info",
    ACTIVE: "success",
    BREACHED: "error",
    SUCCESS: "success",
  };
  return colors[status] || "default";
};

export const getStatusLabel = (statusCode) => {
  const labels = {
    0: "CREATED",
    1: "FUNDED",
    2: "ACTIVE",
    3: "BREACHED",
    4: "SUCCESS",
  };
  return labels[statusCode] || "UNKNOWN";
};
