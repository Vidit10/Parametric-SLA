import React, { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Grid,
  MenuItem,
  Paper,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
} from "@mui/material";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import { useNavigate } from "react-router-dom";
import contractService from "../services/contractService";
import PageHeader from "../components/PageHeader";
import { tokens } from "../theme";

const metricTypes = [
  { value: "uptime", label: "Uptime (%)", hint: "A reading passes when it is at or above the threshold." },
  { value: "latency", label: "Response latency (ms)", hint: "Higher values are treated as better." },
  { value: "throughput", label: "Request throughput", hint: "Requests served per interval." },
  { value: "errorRate", label: "Error rate (%)", hint: "Higher values are treated as better." },
  { value: "dataTransfer", label: "Data transfer (GB)", hint: "Volume transferred per interval." },
];

const SECONDS_PER_DAY = 86400;
const STEPS = [
  { label: "Terms", description: "Metric, threshold and duration" },
  { label: "Money", description: "Payment, stake and provider" },
  { label: "Review", description: "Confirm and deploy" },
];

const initialForm = {
  metricType: "uptime",
  threshold: "",
  duration: "30",
  paymentAmount: "",
  providerStake: "",
  providerAddress: "",
  description: "",
};

export default function CreateSLA() {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [formData, setFormData] = useState(initialForm);
  const [errors, setErrors] = useState({});

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateStep = (step) => {
    const newErrors = {};

    if (step === 0) {
      if (!formData.metricType) newErrors.metricType = "Choose a metric";

      const threshold = Number(formData.threshold);
      if (formData.threshold === "" || Number.isNaN(threshold)) {
        newErrors.threshold = "Enter a threshold";
      } else if (!Number.isInteger(threshold) || threshold < 0) {
        newErrors.threshold = "Use a non-negative whole number";
      }

      const duration = Number(formData.duration);
      if (!formData.duration || Number.isNaN(duration) || !Number.isInteger(duration) || duration < 1) {
        newErrors.duration = "Enter a whole number of days (minimum 1)";
      }
    }

    if (step === 1) {
      const payment = Number(formData.paymentAmount);
      if (!formData.paymentAmount || Number.isNaN(payment) || payment <= 0) {
        newErrors.paymentAmount = "Payment must be greater than 0";
      }

      const stake = Number(formData.providerStake);
      if (!formData.providerStake || Number.isNaN(stake) || stake <= 0) {
        newErrors.providerStake = "Stake must be greater than 0";
      }

      if (!formData.providerAddress) {
        newErrors.providerAddress = "Enter the provider wallet address";
      } else if (!/^0x[a-fA-F0-9]{40}$/.test(formData.providerAddress)) {
        newErrors.providerAddress = "Enter a valid Ethereum address (0x followed by 40 hex characters)";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(activeStep)) {
      setActiveStep((prev) => prev + 1);
    }
  };

  const handleSubmit = async () => {
    if (!validateStep(2)) return;

    setLoading(true);
    setErrors({});

    try {
      await contractService.verifyContractDeployment();
      const created = await contractService.createSLA({
        provider: formData.providerAddress,
        metric: formData.metricType,
        threshold: Number(formData.threshold),
        duration: Number(formData.duration) * SECONDS_PER_DAY,
        clientPayment: Number(formData.paymentAmount),
        providerStake: Number(formData.providerStake),
      });
      setResult(created);
    } catch (error) {
      setErrors({ submit: error.message || "Failed to create SLA" });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData(initialForm);
    setErrors({});
    setResult(null);
    setActiveStep(0);
  };

  const totalAtRisk = (
    Number(formData.paymentAmount || 0) + Number(formData.providerStake || 0)
  ).toFixed(2);
  const selectedMetric = metricTypes.find((t) => t.value === formData.metricType);

  if (result) {
    return (
      <Container maxWidth="sm" sx={{ py: { xs: 4, md: 6 } }}>
        <Card>
          <CardContent sx={{ textAlign: "center", py: 4 }}>
            <Box
              aria-hidden="true"
              sx={{
                width: 52,
                height: 52,
                borderRadius: "14px",
                backgroundColor: tokens.color.successSoft,
                color: tokens.color.success,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                mx: "auto",
                mb: 2,
              }}
            >
              <CheckCircleOutlineIcon />
            </Box>
            <Typography variant="h5" sx={{ mb: 1 }}>
              SLA created and funded
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3, maxWidth: "48ch", mx: "auto" }}>
              The contract is deployed and the client payment is held in escrow. The provider can now
              accept the offer and deposit their stake.
            </Typography>

            <Box
              sx={{
                textAlign: "left",
                p: 2,
                borderRadius: 2,
                backgroundColor: tokens.color.surfaceMuted,
                border: `1px solid ${tokens.color.border}`,
                mb: 3,
              }}
            >
              <Typography variant="caption" color="text.secondary">
                Contract address
              </Typography>
              <Typography variant="body2" className="mono" sx={{ wordBreak: "break-all", mb: 1.5 }}>
                {result.slaAddress}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Creation transaction
              </Typography>
              <Typography variant="body2" className="mono" sx={{ wordBreak: "break-all" }}>
                {result.transactionHash}
              </Typography>
            </Box>

            <Box sx={{ display: "flex", gap: 1, justifyContent: "center", flexWrap: "wrap" }}>
              <Button variant="contained" onClick={() => navigate("/sla-list")}>
                View my SLAs
              </Button>
              <Button variant="outlined" onClick={resetForm}>
                Create another
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 4 }, px: { xs: 2, sm: 3 } }}>
      <PageHeader
        title="Create SLA"
        description="Define the terms once. The payment and the provider stake are held by the contract until it settles."
      />

      <Card>
        <CardContent>
          <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
            {STEPS.map((step) => (
              <Step key={step.label}>
                <StepLabel
                  optional={
                    <Typography variant="caption" color="text.secondary">
                      {step.description}
                    </Typography>
                  }
                >
                  {step.label}
                </StepLabel>
              </Step>
            ))}
          </Stepper>

          {errors.submit && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errors.submit}
            </Alert>
          )}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (activeStep === STEPS.length - 1) handleSubmit();
            }}
          >
            {activeStep === 0 && (
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    select
                    fullWidth
                    label="Metric"
                    name="metricType"
                    value={formData.metricType}
                    onChange={handleInputChange}
                    error={!!errors.metricType}
                    helperText={errors.metricType || selectedMetric?.hint}
                  >
                    {metricTypes.map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Threshold"
                    name="threshold"
                    type="number"
                    inputProps={{ step: "1", min: "0" }}
                    value={formData.threshold}
                    onChange={handleInputChange}
                    error={!!errors.threshold}
                    helperText={errors.threshold || "Whole number, e.g. 95 for 95% uptime"}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Duration (days)"
                    name="duration"
                    type="number"
                    inputProps={{ step: "1", min: "1" }}
                    value={formData.duration}
                    onChange={handleInputChange}
                    error={!!errors.duration}
                    helperText={errors.duration || "Monitoring period after activation"}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    label="Description (optional)"
                    name="description"
                    placeholder="Notes about the service and how it is measured"
                    value={formData.description}
                    onChange={handleInputChange}
                  />
                </Grid>
              </Grid>
            )}

            {activeStep === 1 && (
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Paper
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      backgroundColor: tokens.color.infoSoft,
                      color: tokens.color.info,
                      border: "none",
                    }}
                  >
                    <Typography variant="body2">
                      The client payment and the provider stake are both held by the SLA contract. The
                      provider receives the full pool on success; the client receives it on a breach.
                    </Typography>
                  </Paper>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Payment amount (ETH)"
                    name="paymentAmount"
                    type="number"
                    inputProps={{ step: "0.01", min: "0" }}
                    value={formData.paymentAmount}
                    onChange={handleInputChange}
                    error={!!errors.paymentAmount}
                    helperText={errors.paymentAmount || "Paid to the provider on success"}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Required provider stake (ETH)"
                    name="providerStake"
                    type="number"
                    inputProps={{ step: "0.01", min: "0" }}
                    value={formData.providerStake}
                    onChange={handleInputChange}
                    error={!!errors.providerStake}
                    helperText={errors.providerStake || "Forfeited to the client on breach"}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Provider wallet address"
                    name="providerAddress"
                    placeholder="0x..."
                    value={formData.providerAddress}
                    onChange={handleInputChange}
                    error={!!errors.providerAddress}
                    helperText={errors.providerAddress || "The wallet that will accept and stake on this SLA"}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      p: 2,
                      borderRadius: 2,
                      backgroundColor: tokens.color.surfaceMuted,
                      border: `1px solid ${tokens.color.border}`,
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      Total escrow at risk
                    </Typography>
                    <Typography variant="h6">{totalAtRisk} ETH</Typography>
                  </Box>
                </Grid>
              </Grid>
            )}

            {activeStep === 2 && (
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Paper
                    sx={{
                      p: 2.5,
                      borderRadius: 2,
                      border: `1px solid ${tokens.color.border}`,
                      boxShadow: "none",
                    }}
                  >
                    <Grid container spacing={2}>
                      <Grid item xs={6} sm={3}>
                        <Typography variant="caption" color="text.secondary">
                          Metric
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {selectedMetric?.label}
                        </Typography>
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <Typography variant="caption" color="text.secondary">
                          Threshold
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {formData.threshold}
                        </Typography>
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <Typography variant="caption" color="text.secondary">
                          Duration
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {formData.duration} days
                        </Typography>
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <Typography variant="caption" color="text.secondary">
                          Total escrow
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {totalAtRisk} ETH
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="caption" color="text.secondary">
                          Client payment
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {formData.paymentAmount} ETH
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="caption" color="text.secondary">
                          Provider stake
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {formData.providerStake} ETH
                        </Typography>
                      </Grid>
                      <Grid item xs={12}>
                        <Typography variant="caption" color="text.secondary">
                          Provider wallet
                        </Typography>
                        <Typography variant="body2" className="mono" sx={{ wordBreak: "break-all" }}>
                          {formData.providerAddress}
                        </Typography>
                      </Grid>
                    </Grid>
                  </Paper>
                </Grid>

                <Grid item xs={12}>
                  <Alert severity="info">
                    Submitting deploys the SLA contract and deposits your payment into escrow in two
                    transactions. You will be asked to confirm both in MetaMask.
                  </Alert>
                </Grid>
              </Grid>
            )}

            <Box sx={{ display: "flex", justifyContent: "space-between", mt: 4, gap: 1 }}>
              <Button disabled={activeStep === 0 || loading} onClick={() => setActiveStep((prev) => prev - 1)}>
                Back
              </Button>

              {activeStep === STEPS.length - 1 ? (
                <Button variant="contained" onClick={handleSubmit} disabled={loading} sx={{ minWidth: 150 }}>
                  {loading ? "Deploying..." : "Create SLA"}
                </Button>
              ) : (
                <Button variant="contained" onClick={handleNext}>
                  Continue
                </Button>
              )}
            </Box>
          </form>
        </CardContent>
      </Card>
    </Container>
  );
}
