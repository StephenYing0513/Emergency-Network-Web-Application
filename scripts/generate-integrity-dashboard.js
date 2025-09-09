#!/usr/bin/env node

/**
 * Conceptual Integrity Dashboard Generator
 * 
 * This script takes the analysis results and generates an HTML dashboard
 * for easy visualization of conceptual integrity metrics.
 * 
 * Run with: node scripts/generate-integrity-dashboard.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Input/output directories
const METRICS_DIR = path.join(__dirname, '..', 'docs', 'architecture', 'metrics');
const OUTPUT_FILE = path.join(METRICS_DIR, 'integrity-dashboard.html');

// Read the report data
function readReportData() {
  try {
    const reportPath = path.join(METRICS_DIR, 'conceptual-integrity-report.json');
    if (!fs.existsSync(reportPath)) {
      console.error('Report file not found. Please run the analyzer first.');
      process.exit(1);
    }
    
    return JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  } catch (error) {
    console.error('Error reading report data:', error);
    process.exit(1);
  }
}

// Generate HTML dashboard
function generateDashboard(reportData) {
  const { overallConceptualIntegrityScore, dimensions, date } = reportData;
  
  // Helper functions for styling
  const getScoreColor = (score) => {
    if (score >= 90) return '#4CAF50'; // Green
    if (score >= 75) return '#8BC34A'; // Light Green
    if (score >= 60) return '#FFC107'; // Yellow
    if (score >= 45) return '#FF9800'; // Orange
    return '#F44336'; // Red
  };
  
  const getStatusLabel = (score) => {
    if (score >= 90) return 'Excellent';
    if (score >= 75) return 'Good';
    if (score >= 60) return 'Needs Improvement';
    if (score >= 45) return 'Concerning';
    return 'Critical';
  };
  
  // Generate dimension cards
  const dimensionCards = Object.entries(dimensions).map(([key, data]) => {
    const name = {
      patternApplicationUniformity: 'Pattern Application Uniformity',
      apiInterfaceContractUniformity: 'API/Interface Contract Uniformity',
      errorHandlingConsistency: 'Error Handling Consistency',
      namingConventionConsistency: 'Naming Convention Consistency'
    }[key] || key;
    
    return `
      <div class="dimension-card">
        <h3>${name}</h3>
        <div class="score-container">
          <div class="score-circle" style="background: conic-gradient(${getScoreColor(data.score)} ${data.score}%, #e0e0e0 0);">
            <div class="score-inner">
              <span class="score-value">${data.score.toFixed(1)}%</span>
            </div>
          </div>
          <div class="score-status" style="color: ${getScoreColor(data.score)}">
            ${getStatusLabel(data.score)}
          </div>
        </div>
      </div>
    `;
  }).join('');
  
  // Generate HTML content
  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>ESN Conceptual Integrity Dashboard</title>
      <style>
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 1200px;
          margin: 0 auto;
          padding: 20px;
          background-color: #f9f9f9;
        }
        
        h1, h2, h3 {
          color: #2c3e50;
        }
        
        .dashboard-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 30px;
          padding-bottom: 20px;
          border-bottom: 1px solid #e0e0e0;
        }
        
        .overall-score {
          display: flex;
          flex-direction: column;
          align-items: center;
          background-color: white;
          padding: 20px;
          border-radius: 10px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        
        .score-circle {
          width: 150px;
          height: 150px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 10px;
        }
        
        .score-inner {
          width: 130px;
          height: 130px;
          border-radius: 50%;
          background-color: white;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .score-value {
          font-size: 2.5rem;
          font-weight: bold;
          color: #333;
        }
        
        .score-status {
          font-size: 1.5rem;
          font-weight: bold;
        }
        
        .dimensions-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
          gap: 20px;
          margin-bottom: 40px;
        }
        
        .dimension-card {
          background-color: white;
          padding: 20px;
          border-radius: 10px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          text-align: center;
        }
        
        .dimension-card h3 {
          margin-top: 0;
          font-size: 1.3rem;
          margin-bottom: 20px;
          min-height: 50px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .dimension-card .score-circle {
          width: 120px;
          height: 120px;
          margin: 0 auto 15px;
        }
        
        .dimension-card .score-inner {
          width: 100px;
          height: 100px;
        }
        
        .dimension-card .score-value {
          font-size: 1.8rem;
        }
        
        .score-container {
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        
        .recommendations {
          background-color: white;
          padding: 20px;
          border-radius: 10px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          margin-bottom: 40px;
        }
        
        .recommendations h2 {
          margin-top: 0;
          border-bottom: 1px solid #e0e0e0;
          padding-bottom: 10px;
        }
        
        .recommendation-item {
          padding: 10px 0;
          border-bottom: 1px solid #f0f0f0;
        }
        
        .audit-info {
          font-size: 0.9rem;
          color: #666;
          text-align: center;
          margin-top: 40px;
        }
        
        .view-report-btn {
          display: inline-block;
          background-color: #3498db;
          color: white;
          padding: 10px 20px;
          text-decoration: none;
          border-radius: 5px;
          transition: background-color 0.3s;
          margin-top: 20px;
        }
        
        .view-report-btn:hover {
          background-color: #2980b9;
        }
      </style>
    </head>
    <body>
      <div class="dashboard-header">
        <div>
          <h1>Conceptual Integrity Dashboard</h1>
          <p>Measuring the coherence and consistency of the ESN codebase</p>
          <p><strong>Audit Date:</strong> ${new Date(date).toLocaleDateString()}</p>
        </div>
        <div class="overall-score">
          <h2>Overall Score</h2>
          <div class="score-circle" style="background: conic-gradient(${getScoreColor(overallConceptualIntegrityScore)} ${overallConceptualIntegrityScore}%, #e0e0e0 0);">
            <div class="score-inner">
              <span class="score-value">${overallConceptualIntegrityScore.toFixed(1)}%</span>
            </div>
          </div>
          <div class="score-status" style="color: ${getScoreColor(overallConceptualIntegrityScore)}">
            ${getStatusLabel(overallConceptualIntegrityScore)}
          </div>
        </div>
      </div>
      
      <h2>Integrity Dimensions</h2>
      <div class="dimensions-grid">
        ${dimensionCards}
      </div>
      
      <div class="recommendations">
        <h2>Improvement Recommendations</h2>
        <div id="recommendations-list">
          ${generateRecommendations(reportData)}
        </div>
        <div style="text-align: center;">
          <a href="conceptual-integrity-report.md" class="view-report-btn">View Full Report</a>
        </div>
      </div>
      
      <div class="audit-info">
        <p>This dashboard is generated automatically by the Conceptual Integrity Analyzer. To regenerate, run <code>npm run analyze:integrity</code>.</p>
      </div>
    </body>
    </html>
  `;
  
  return html;
}

// Generate improvement recommendations
function generateRecommendations(reportData) {
  const { dimensions } = reportData;
  let recommendations = [];
  
  // Component patterns
  const componentTypes = dimensions.patternApplicationUniformity.details.componentTypes;
  Object.entries(componentTypes).forEach(([typeName, typeData]) => {
    Object.entries(typeData.patterns).forEach(([patternName, patternData]) => {
      if (patternData.score < 75 && patternData.required) {
        recommendations.push(`<div class="recommendation-item">
          <strong>Pattern Application:</strong> Improve <strong>${patternName}</strong> consistency 
          in <strong>${typeName}</strong> (${patternData.score.toFixed(2)}%)
        </div>`);
      }
    });
  });
  
  // Interface patterns
  const interfaceTypes = dimensions.apiInterfaceContractUniformity.details.interfaceTypes;
  Object.entries(interfaceTypes).forEach(([typeName, typeData]) => {
    Object.entries(typeData.patterns).forEach(([patternName, patternData]) => {
      if (patternData.score < 75 && patternData.required) {
        recommendations.push(`<div class="recommendation-item">
          <strong>Interface Consistency:</strong> Standardize <strong>${patternName}</strong> 
          in <strong>${typeName}</strong> interfaces (${patternData.score.toFixed(2)}%)
        </div>`);
      }
    });
  });
  
  // Error handling patterns
  const errorPatterns = dimensions.errorHandlingConsistency.details.patterns;
  Object.entries(errorPatterns).forEach(([patternName, patternData]) => {
    if (patternData.score < 75 && patternData.required) {
      recommendations.push(`<div class="recommendation-item">
        <strong>Error Handling:</strong> Ensure consistent <strong>${patternName}</strong> 
        across the system (${patternData.score.toFixed(2)}%)
      </div>`);
    }
  });
  
  // Naming conventions
  const componentTypesNaming = dimensions.namingConventionConsistency.details.componentTypes;
  Object.entries(componentTypesNaming).forEach(([typeName, typeData]) => {
    if (typeData.score < 75) {
      let item = `<div class="recommendation-item">
        <strong>Naming Convention:</strong> Fix naming issues in <strong>${typeName}</strong> 
        (${typeData.score.toFixed(2)}%)`;
      
      if (typeData.nonConforming.length > 0) {
        item += `<br><small>Non-conforming files: ${typeData.nonConforming.join(', ')}</small>`;
      }
      
      item += '</div>';
      recommendations.push(item);
    }
  });
  
  if (recommendations.length > 0) {
    return recommendations.join('');
  } else {
    return `<div class="recommendation-item">
      All aspects of conceptual integrity are in good standing! Continue maintaining the current patterns and conventions.
    </div>`;
  }
}

// Main execution
try {
  // Ensure output directory exists
  if (!fs.existsSync(METRICS_DIR)) {
    fs.mkdirSync(METRICS_DIR, { recursive: true });
  }
  
  // Read report data and generate dashboard
  const reportData = readReportData();
  const dashboardHtml = generateDashboard(reportData);
  
  // Write HTML to file
  fs.writeFileSync(OUTPUT_FILE, dashboardHtml);
  
  console.log(`Dashboard generated at: ${OUTPUT_FILE}`);
} catch (error) {
  console.error('Error generating dashboard:', error);
  process.exit(1);
} 