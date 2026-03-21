import React, { useEffect, useState } from "react";
import { Alert, Box, Typography } from "@mui/material";
import contractService from "../services/contractService";
import useSLAStore from "../store/slaStore";

function EventListener() {
  const [events, setEvents] = useState([]);
  const { addSLA } = useSLAStore();

  useEffect(() => {
    const setupEventListener = async () => {
      try {
        await contractService.listenToEvents((event) => {
          console.log("Event received:", event);

          if (event.type === "SLACreated") {
            addSLA({
              address: event.sla,
              client: event.client,
              metric: event.metric,
            });
          }

          // Add event to list (keep last 10)
          setEvents((prev) => [event, ...prev].slice(0, 10));
        });
      } catch (error) {
        console.error("Failed to set up event listener:", error);
      }
    };

    setupEventListener();
  }, [addSLA]);

  if (events.length === 0) {
    return (
      <Typography color="textSecondary" variant="body2">
        Listening for contract events...
      </Typography>
    );
  }

  return (
    <Box sx={{ mt: 2 }}>
      <Typography variant="h6" gutterBottom>
        Recent Events
      </Typography>
      {events.map((event, index) => (
        <Alert key={index} severity="info" sx={{ mb: 1 }}>
          <strong>{event.type}</strong>
          {event.sla && ` - ${event.sla.substring(0, 10)}...`}
        </Alert>
      ))}
    </Box>
  );
}

export default EventListener;
