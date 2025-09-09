#!/bin/bash

# Conceptual Integrity Check Script
# This script runs the conceptual integrity analyzer and generates the dashboard

echo "=========================================================="
echo "  ESN Conceptual Integrity Analysis"
echo "=========================================================="

# Create output directories if they don't exist
mkdir -p ./docs/architecture/metrics

# Run the main analyzer
echo -e "\n[1/2] Running Conceptual Integrity Analyzer..."
node ./scripts/analyze-conceptual-integrity.js

# Generate the dashboard
echo -e "\n[2/2] Generating Conceptual Integrity Dashboard..."
node ./scripts/generate-integrity-dashboard.js

echo -e "\n=========================================================="
echo "  Analysis Complete!"
echo "=========================================================="
echo -e "\nReports are available in docs/architecture/metrics/:"
echo "  - conceptual-integrity-report.json (raw data)"
echo "  - conceptual-integrity-report.md (markdown report)"
echo "  - integrity-dashboard.html (visual dashboard)"
echo -e "\nTo view the dashboard, open the HTML file in your browser:"
echo "  open docs/architecture/metrics/integrity-dashboard.html"
echo -e "\n==========================================================" 