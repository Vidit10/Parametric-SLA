import React, { useState } from "react";
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  TextField,
  Button,
  Grid,
  MenuItem,
  Alert,
  CircularProgress,
  Typography,
  Stepper,
  Step,
  StepLabel,
  Paper,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import contractService from "../services/contractService";
import useSLAStore from "../store/slaStore";

const metricTypes = [
  { value: "uptime", label: "Uptime %" },
  { value: "latency", label: "Response Latency (ms)" },
  { value: "throughput", label: "Request Throughput" },
  { value: "errorRate", label: "Error Rate %" },
  { value: "dataTransfer", label: "Data Transfer (GB)" },
];

export default function CreateSLA() {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    metricType: "uptime",
    threshold: "",
    duration: "30",
    paymentAmount: "",
    providerStake: "",
    providerAddress: "",
    description: "",
  });
  const [errors, setErrors] = useState({});
  const { setError: setStoreError } = useSLAStore();

  const steps = ["SLA Details", "Financial Terms", "Review & Submit"];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateStep = (step) => {
    const newErrors = {};

    if (step === 0) {
      if (!formData.metricType)
        newErrors.metricType = "Metric type is required";
      if (!formData.threshold) newErrors.threshold = "Threshold is required";
      if (isNaN(parseFloat(formData.threshold)))
        newErrors.threshold = "Threshold must be a number";
      if (!formData.duration) newErrors.duration = "Duration is required";
      if (isNaN(parseInt(formData.duration)))
        newErrors.duration = "Duration must be a number";
    }

    if (step === 1) {
      if (!formData.paymentAmount)
        newErrors.paymentAmount = "Payment amount is required";
      if (isNaN(parseFloat(formData.paymentAmount)))
        newErrors.paymentAmount = "Payment must be a number";
      if (!formData.providerStake)
        newErrors.providerStake = "Provider stake is required";
      if (isNaN(parseFloat(formData.providerStake)))
        newErrors.providerStake = "Stake must be a number";
      if (!formData.providerAddress)
        newErrors.providerAddress = "Provider address is required";
      if (!/^0x[a-fA-F0-9]{40}$/.test(formData.providerAddress))
        newErrors.providerAddress = "Invalid Ethereum address format";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(activeStep)) {
      setActiveStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateStep(2)) return;

    setLoading(true);
    try {
      // First, verify the contract is deployed
      console.log("🔍 Step 1: Verifying contract deployment...");
      await contractService.verifyContractDeployment();
      console.log("✅ Contract verified");

      // Now create the SLA
      console.log("🚀 Step 2: Creating SLA...");
      const result = await contractService.createSLA({
        provider: formData.providerAddress,
        metric: formData.metricType,
        threshold: parseFloat(formData.threshold),
        duration: parseInt(formData.duration),
        clientPayment: parseFloat(formData.paymentAmount),
        providerStake: parseFloat(formData.providerStake),
      });

      console.log("✅ SLA created and client-funded:", result);
      setSubmitted(true);

      setTimeout(() => {
        navigate("/dashboard");
      }, 2000);
    } catch (error) {
      const errorMsg = error.message || "Failed to create SLA";
      console.error("❌ Error creating SLA:", error);
      setErrors({ submit: errorMsg });
      setStoreError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <Box
        sx={{
          pt: 4,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "100vh",
        }}
      >
        <Card sx={{ maxWidth: 500, width: "100%", textAlign: "center", p: 3 }}>
          <CardContent>
            <Box sx={{ mb: 2, fontSize: "48px" }}>✅</Box>
            <Typography variant="h5" sx={{ mb: 1 }}>
              SLA Created Successfully!
            </Typography>
            <Typography color="textSecondary" sx={{ mb: 3 }}>
              Your SLA agreement has been created, and client escrow payment is
              already funded. It is now waiting for provider acceptance and
              stake funding.
            </Typography>
            <CircularProgress size={40} />
          </CardContent>
        </Card>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 700, mx: "auto", pt: 4, pb: 6, px: 2 }}>
      <Card>
        <CardHeader
          title="Create New SLA"
          subheader="Set up a new Service Level Agreement"
        />
        <CardContent>
          <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
            {steps.map((label, index) => (
              <Step key={index}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>

          {errors.submit && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errors.submit}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            {/* Step 1: SLA Details */}
            {activeStep === 0 && (
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    select
                    fullWidth
                    label="Metric Type"
                    name="metricType"
                    value={formData.metricType}
                    onChange={handleInputChange}
                    error={!!errors.metricType}
                    helperText={errors.metricType}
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
                    label="Threshold Value"
                    name="threshold"
                    type="number"
                    inputProps={{ step: "0.01", min: "0" }}
                    value={formData.threshold}
                    onChange={handleInputChange}
                    error={!!errors.threshold}
                    helperText={errors.threshold || "e.g., 99.5 for uptime"}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="SLA Duration (days)"
                    name="duration"
                    type="number"
                    inputProps={{ step: "1", min: "1" }}
                    value={formData.duration}
                    onChange={handleInputChange}
                    error={!!errors.duration}
                    helperText={errors.duration}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    minRows={3}
                    label="Description (Optional)"
                    name="description"
                    placeholder="Describe the SLA requirements and expectations..."
                    value={formData.description}
                    onChange={handleInputChange}
                  />
                </Grid>
              </Grid>
            )}

            {/* Step 2: Financial Terms */}
            {activeStep === 1 && (
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Paper
                    sx={{
                      p: 2,
                      mb: 2,
                      bgcolor: "info.light",
                      color: "info.dark",
                      borderRadius: "8px",
                    }}
                  >
                    <Typography variant="body2">
                      💡 Set the payment amount for completion and the required
                      provider stake. These amounts will be held in escrow.
                    </Typography>
                  </Paper>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Payment Amount (ETH)"
                    name="paymentAmount"
                    type="number"
                    inputProps={{ step: "0.01", min: "0" }}
                    value={formData.paymentAmount}
                    onChange={handleInputChange}
                    error={!!errors.paymentAmount}
                    helperText={
                      errors.paymentAmount || "Amount to pay if SLA is met"
                    }
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Required Provider Stake (ETH)"
                    name="providerStake"
                    type="number"
                    inputProps={{ step: "0.01", min: "0" }}
                    value={formData.providerStake}
                    onChange={handleInputChange}
                    error={!!errors.providerStake}
                    helperText={
                      errors.providerStake || "Amount provider must stake"
                    }
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Provider Wallet Address"
                    name="providerAddress"
                    placeholder="0x..."
                    value={formData.providerAddress}
                    onChange={handleInputChange}
                    error={!!errors.providerAddress}
                    helperText={
                      errors.providerAddress || "Ethereum address of the provider"
                    }
                  />
                </Grid>

                <Grid item xs={12}>
                  <Paper
                    sx={{
                      p: 2,
                      bgcolor: "success.light",
                      color: "success.dark",
                      borderRadius: "8px",
                    }}
                  >
                    <Typography variant="body2">
                      <strong>Total at Risk:</strong>{" "}
                      {(
                        parseFloat(formData.paymentAmount || 0) +
                        parseFloat(formData.providerStake || 0)
                      ).toFixed(2)}{" "}
                      ETH
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>
            )}

            {/* Step 3: Review & Submit */}
            {activeStep === 2 && (
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Typography variant="h6" sx={{ mb: 2 }}>
                    Review SLA Details
                  </Typography>
                </Grid>

                <Grid item xs={12}>
                  <Paper sx={{ p: 2, mb: 2 }}>
                    <Grid container spacing={2}>
                      <Grid item xs={6} sm={3}>
                        <Typography variant="caption" color="textSecondary">
                          Metric
                        </Typography>
                        <Typography variant="body1">
                          {
                            metricTypes.find(
                              (t) => t.value === formData.metricType,
                            )?.label
                          }
                        </Typography>
                      </Grid>

                      <Grid item xs={6} sm={3}>
                        <Typography variant="caption" color="textSecondary">
                          Threshold
                        </Typography>
                        <Typography variant="body1">
                          {formData.threshold}
                        </Typography>
                      </Grid>

                      <Grid item xs={6} sm={3}>
                        <Typography variant="caption" color="textSecondary">
                          Duration
                        </Typography>
                        <Typography variant="body1">
                          {formData.duration} days
                        </Typography>
                      </Grid>

                      <Grid item xs={6} sm={3}>
                        <Typography variant="caption" color="textSecondary">
                          Status
                        </Typography>
                        <Typography
                          variant="body1"
                          sx={{ color: "success.main" }}
                        >
                          Ready
                        </Typography>
                      </Grid>
                    </Grid>
                  </Paper>
                </Grid>

                <Grid item xs={12}>
                  <Paper sx={{ p: 2 }}>
                    <Grid container spacing={2}>
                      <Grid item xs={6}>
                        <Typography variant="caption" color="textSecondary">
                          Client Payment
                        </Typography>
                        <Typography variant="h6">
                          {formData.paymentAmount} ETH
                        </Typography>
                      </Grid>

                      <Grid item xs={6}>
                        <Typography variant="caption" color="textSecondary">
                          Provider Stake
                        </Typography>
                        <Typography variant="h6">
                          {formData.providerStake} ETH
                        </Typography>
                      </Grid>

                      <Grid
                        item
                        xs={12}
                        sx={{
                          borderTop: "1px solid",
                          borderColor: "divider",
                          pt: 1,
                        }}
                      >
                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            Total at Risk
                          </Typography>
                          <Typography
                            variant="h6"
                            sx={{ color: "primary.main" }}
                          >
                            {(
                              parseFloat(formData.paymentAmount || 0) +
                              parseFloat(formData.providerStake || 0)
                            ).toFixed(2)}{" "}
                            ETH
                          </Typography>
                        </Box>
                      </Grid>
                    </Grid>
                  </Paper>
                </Grid>

                <Grid item xs={12}>
                  <Alert severity="info">
                    By submitting, you agree to the terms and conditions. Your
                    funds will be locked in the smart contract.
                  </Alert>
                </Grid>
              </Grid>
            )}

            {/* Navigation Buttons */}
            <Box
              sx={{ display: "flex", justifyContent: "space-between", mt: 4 }}
            >
              <Button disabled={activeStep === 0} onClick={handleBack}>
                Back
              </Button>

              <Box>
                {activeStep === steps.length - 1 ? (
                  <Button
                    variant="contained"
                    color="primary"
                    onClick={handleSubmit}
                    disabled={loading}
                    sx={{ minWidth: 140 }}
                  >
                    {loading ? <CircularProgress size={24} /> : "Create SLA"}
                  </Button>
                ) : (
                  <Button
                    variant="contained"
                    color="primary"
                    onClick={handleNext}
                  >
                    Next
                  </Button>
                )}
              </Box>
            </Box>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
}
