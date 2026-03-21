import { useState, useEffect } from "react";
import contractService from "../services/contractService";

export const useContractConnection = () => {
  const [connected, setConnected] = useState(false);
  const [account, setAccount] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const connectWallet = async () => {
      try {
        const account = await contractService.requestAccount();
        await contractService.initializeProvider();
        setAccount(account);
        setConnected(true);
      } catch (err) {
        setError(err.message);
      }
    };

    if (window.ethereum) {
      connectWallet();
    } else {
      setError("MetaMask is not installed");
    }
  }, []);

  return { connected, account, error };
};

export const useSLAList = () => {
  const [slas, setSLAs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSLAs = async () => {
      try {
        setLoading(true);
        const slaList = await contractService.getSLAList();
        setSLAs(slaList);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchSLAs();
  }, []);

  return { slas, loading, error };
};
