#!/usr/bin/env node

/**
 * Comprehensive Conceptual Integrity Analyzer
 * 
 * This script analyzes multiple aspects of conceptual integrity:
 * 1. Pattern Application Uniformity (Component Consistency)
 * 2. API/Interface Contract Uniformity 
 * 3. Error Handling Consistency (Cross-cutting Concerns)
 * 4. Naming Convention Consistency
 * 
 * Run with: node scripts/analyze-conceptual-integrity.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import glob from 'glob';

// Get current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// For ES modules with glob
const { sync: globSync } = glob;

// Output directory for reports
const OUTPUT_DIR = path.join(__dirname, '..', 'docs', 'architecture', 'metrics');

// Create output directory if it doesn't exist
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// -------------------------------------------------------------------------------
// 1. PATTERN APPLICATION UNIFORMITY (COMPONENT CONSISTENCY)
// -------------------------------------------------------------------------------

function analyzeComponentConsistency() {
  console.log('Analyzing Component Pattern Consistency...');
  
  const componentTypes = {
    controllers: {
      glob: 'controllers/*Controller.js',
      patterns: [
        { name: 'Async function usage', regex: /export\s+(?:const|function|async function).*?\s*=\s*async/, required: true },
        { name: 'Try-catch blocks', regex: /try\s*{[\s\S]*?}\s*catch\s*\(/, required: true },
        { name: 'Model imports', regex: /import.*from ['"]\.\.\/models/, required: true },
        { name: 'Standard response format', regex: /res\.status\(.*?\)\.json\(/, required: true },
        { name: 'Request validation', regex: /(?:if\s*\(!\w+\)|if\s*\([^)]*===\s*(?:null|undefined))/, required: false }
      ]
    },
    models: {
      glob: 'models/*.js',
      patterns: [
        { name: 'Schema definition', regex: /(?:mongoose\.Schema|new Schema)/, required: true },
        { name: 'Static methods', regex: /(?:schema\.statics|statics\s*:)/, required: false },
        { name: 'Instance methods', regex: /(?:schema\.methods|methods\s*:)/, required: false },
        { name: 'Model export', regex: /(?:mongoose\.model|export\s+(?:default|const|let))/, required: true },
      ]
    },
    routes: {
      glob: 'routes/*Route.js',
      patterns: [
        { name: 'Router setup', regex: /(?:express\.Router|Router\(\))/, required: true },
        { name: 'Controller usage', regex: /Controller\./, required: true },
        { name: 'Request methods', regex: /(?:router\.|app\.)(?:get|post|put|delete)/, required: true },
        { name: 'Middleware usage', regex: /(?:verifyJWT|authMiddleware|checkUserPrivilege)/, required: false }
      ]
    },
    middleware: {
      glob: 'middlewares/*.js',
      patterns: [
        { name: 'Next function usage', regex: /next\(/, required: true },
        { name: 'Export pattern', regex: /export\s+(?:default|const|function)/, required: true }
      ]
    }
  };

  const results = {
    componentTypes: {},
    overall: {
      totalChecks: 0,
      passedChecks: 0,
      score: 0
    }
  };

  // Analyze each component type
  Object.entries(componentTypes).forEach(([typeName, typeConfig]) => {
    const patterns = typeConfig.patterns;
    const files = globSync(typeConfig.glob);
    
    results.componentTypes[typeName] = {
      files: {},
      patterns: {},
      totalChecks: 0,
      passedChecks: 0,
      score: 0
    };
    
    // Initialize pattern statistics
    patterns.forEach(pattern => {
      results.componentTypes[typeName].patterns[pattern.name] = {
        required: pattern.required,
        total: 0,
        passed: 0,
        score: 0
      };
    });
    
    // Analyze each file
    files.forEach(file => {
      const relativeFile = path.relative(process.cwd(), file);
      const content = fs.readFileSync(file, 'utf8');
      
      results.componentTypes[typeName].files[relativeFile] = {
        checks: {}
      };
      
      // Check each pattern
      patterns.forEach(pattern => {
        const passes = pattern.regex.test(content);
        
        // Store result
        results.componentTypes[typeName].files[relativeFile].checks[pattern.name] = passes;
        
        // Update statistics
        results.componentTypes[typeName].totalChecks++;
        results.overall.totalChecks++;
        
        if (passes) {
          results.componentTypes[typeName].passedChecks++;
          results.overall.passedChecks++;
        }
        
        results.componentTypes[typeName].patterns[pattern.name].total++;
        if (passes) {
          results.componentTypes[typeName].patterns[pattern.name].passed++;
        }
      });
    });
    
    // Calculate scores
    Object.entries(results.componentTypes[typeName].patterns).forEach(([patternName, stats]) => {
      stats.score = stats.total > 0 ? (stats.passed / stats.total) * 100 : 0;
    });
    
    // Calculate overall score for this component type
    const totalChecks = results.componentTypes[typeName].totalChecks;
    const passedChecks = results.componentTypes[typeName].passedChecks;
    results.componentTypes[typeName].score = totalChecks > 0 ? (passedChecks / totalChecks) * 100 : 0;
  });
  
  // Calculate overall score
  results.overall.score = results.overall.totalChecks > 0 
    ? (results.overall.passedChecks / results.overall.totalChecks) * 100 
    : 0;
  
  // Print summary
  console.log(`Overall Component Consistency Score: ${results.overall.score.toFixed(2)}%`);
  Object.entries(results.componentTypes).forEach(([typeName, typeData]) => {
    console.log(`- ${typeName}: ${typeData.score.toFixed(2)}%`);
  });
  
  // Save results
  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'component-consistency.json'),
    JSON.stringify(results, null, 2)
  );
  
  return results;
}

// -------------------------------------------------------------------------------
// 2. API/INTERFACE CONTRACT UNIFORMITY
// -------------------------------------------------------------------------------

function analyzeInterfaceConsistency() {
  console.log('\nAnalyzing API/Interface Contract Uniformity...');
  
  const interfacePatterns = {
    restApi: {
      glob: 'controllers/*Controller.js',
      patterns: [
        { name: 'Success response format', regex: /res\.status\((?:200|201)\)\.json\(\{(?:\s*["']?success["']?\s*:\s*true|[^}]*)\}/, required: true },
        { name: 'Error response format', regex: /res\.status\((?:4|5)\d\d\)\.json\(\{(?:\s*["']?(?:success|status)["']?\s*:\s*false|[^}]*)\}/, required: true },
        { name: 'Consistent message field', regex: /["']message["']\s*:/, required: true },
        { name: 'Consistent data field', regex: /["'](?:data|results?)["']\s*:/, required: false }
      ]
    },
    socketEvents: {
      glob: ['utils/socketHandler.js', 'utils/*socket*.js'],
      patterns: [
        { name: 'Event naming convention', regex: /(?:socket|io)\.(?:on|emit)\(['"]([a-z]+)([A-Z][a-zA-Z]+)/, required: true },
        { name: 'Event payload structure', regex: /(?:socket|io)\.emit\(['"].*?['"],\s*\{/, required: true },
      ]
    }
  };
  
  const results = {
    interfaceTypes: {},
    overall: {
      totalChecks: 0,
      passedChecks: 0,
      score: 0
    }
  };
  
  // Analyze each interface type
  Object.entries(interfacePatterns).forEach(([typeName, typeConfig]) => {
    const patterns = typeConfig.patterns;
    const globPattern = Array.isArray(typeConfig.glob) ? typeConfig.glob : [typeConfig.glob];
    const files = [];
    
    // Collect all files from different glob patterns
    globPattern.forEach(pattern => {
      files.push(...globSync(pattern));
    });
    
    results.interfaceTypes[typeName] = {
      files: {},
      patterns: {},
      totalChecks: 0,
      passedChecks: 0,
      score: 0
    };
    
    // Initialize pattern statistics
    patterns.forEach(pattern => {
      results.interfaceTypes[typeName].patterns[pattern.name] = {
        required: pattern.required,
        total: 0,
        passed: 0,
        score: 0
      };
    });
    
    // Analyze each file
    files.forEach(file => {
      const relativeFile = path.relative(process.cwd(), file);
      const content = fs.readFileSync(file, 'utf8');
      
      results.interfaceTypes[typeName].files[relativeFile] = {
        checks: {}
      };
      
      // Skip files that don't have relevant content
      if ((typeName === 'restApi' && !content.includes('res.status')) ||
          (typeName === 'socketEvents' && !content.includes('socket') && !content.includes('io.emit'))) {
        return;
      }
      
      // Check each pattern
      patterns.forEach(pattern => {
        const passes = pattern.regex.test(content);
        
        // Store result
        results.interfaceTypes[typeName].files[relativeFile].checks[pattern.name] = passes;
        
        // Update statistics
        results.interfaceTypes[typeName].totalChecks++;
        results.overall.totalChecks++;
        
        if (passes) {
          results.interfaceTypes[typeName].passedChecks++;
          results.overall.passedChecks++;
        }
        
        results.interfaceTypes[typeName].patterns[pattern.name].total++;
        if (passes) {
          results.interfaceTypes[typeName].patterns[pattern.name].passed++;
        }
      });
    });
    
    // Calculate scores
    Object.entries(results.interfaceTypes[typeName].patterns).forEach(([patternName, stats]) => {
      stats.score = stats.total > 0 ? (stats.passed / stats.total) * 100 : 0;
    });
    
    // Calculate overall score for this interface type
    const totalChecks = results.interfaceTypes[typeName].totalChecks;
    const passedChecks = results.interfaceTypes[typeName].passedChecks;
    results.interfaceTypes[typeName].score = totalChecks > 0 ? (passedChecks / totalChecks) * 100 : 0;
  });
  
  // Calculate overall score
  results.overall.score = results.overall.totalChecks > 0 
    ? (results.overall.passedChecks / results.overall.totalChecks) * 100 
    : 0;
  
  // Print summary
  console.log(`Overall API/Interface Consistency Score: ${results.overall.score.toFixed(2)}%`);
  Object.entries(results.interfaceTypes).forEach(([typeName, typeData]) => {
    console.log(`- ${typeName}: ${typeData.score.toFixed(2)}%`);
  });
  
  // Save results
  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'interface-consistency.json'),
    JSON.stringify(results, null, 2)
  );
  
  return results;
}

// -------------------------------------------------------------------------------
// 3. ERROR HANDLING CONSISTENCY (CROSS-CUTTING CONCERNS)
// -------------------------------------------------------------------------------

function analyzeErrorHandlingConsistency() {
  console.log('\nAnalyzing Error Handling Consistency...');
  
  const errorPatterns = [
    { name: 'Try-catch blocks', regex: /try\s*{[\s\S]*?}\s*catch\s*\(([^)]*)\)\s*{/, required: true },
    { name: 'Error logging', regex: /console\.(?:error|warn)/, required: true },
    { name: 'Consistent status codes', regex: /res\.status\((400|401|403|404|409|500)\)/, required: true },
    { name: 'Structured error response', regex: /\.json\(\{\s*(?:["']?success["']?\s*:\s*false|["']?(?:error|status)["']?\s*:|["']?message["']?\s*:)/, required: true },
    { name: 'Error message in response', regex: /["']message["']\s*:\s*(?:["'].*?["']|err\.message|error\.message)/, required: true }
  ];
  
  const results = {
    files: {},
    patterns: {},
    totalChecks: 0,
    passedChecks: 0,
    score: 0,
    filesWithErrors: 0,
    filesAnalyzed: 0
  };
  
  // Initialize pattern statistics
  errorPatterns.forEach(pattern => {
    results.patterns[pattern.name] = {
      required: pattern.required,
      total: 0,
      passed: 0,
      score: 0
    };
  });
  
  // Find all controller and route files
  const targetFiles = [
    ...globSync('controllers/*.js'),
    ...globSync('routes/*.js')
  ];
  
  // Analyze each file
  targetFiles.forEach(file => {
    const relativeFile = path.relative(process.cwd(), file);
    const content = fs.readFileSync(file, 'utf8');
    
    // Skip files without error handling
    if (!content.includes('catch') && !content.includes('error') && !content.includes('res.status(4')) {
      return;
    }
    
    results.filesWithErrors++;
    results.filesAnalyzed++;
    
    results.files[relativeFile] = {
      checks: {}
    };
    
    // Check each pattern
    errorPatterns.forEach(pattern => {
      const passes = pattern.regex.test(content);
      
      // Store result
      results.files[relativeFile].checks[pattern.name] = passes;
      
      // Update statistics
      results.totalChecks++;
      if (passes) {
        results.passedChecks++;
      }
      
      results.patterns[pattern.name].total++;
      if (passes) {
        results.patterns[pattern.name].passed++;
      }
    });
  });
  
  // Calculate scores
  Object.entries(results.patterns).forEach(([patternName, stats]) => {
    stats.score = stats.total > 0 ? (stats.passed / stats.total) * 100 : 0;
  });
  
  // Calculate overall score
  results.score = results.totalChecks > 0 
    ? (results.passedChecks / results.totalChecks) * 100 
    : 0;
  
  // Print summary
  console.log(`Overall Error Handling Consistency Score: ${results.score.toFixed(2)}%`);
  console.log(`Files analyzed: ${results.filesAnalyzed}, Files with error handling: ${results.filesWithErrors}`);
  Object.entries(results.patterns).forEach(([patternName, stats]) => {
    console.log(`- ${patternName}: ${stats.score.toFixed(2)}%`);
  });
  
  // Save results
  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'error-handling-consistency.json'),
    JSON.stringify(results, null, 2)
  );
  
  return results;
}

// -------------------------------------------------------------------------------
// 4. NAMING CONVENTION CONSISTENCY
// -------------------------------------------------------------------------------

function analyzeNamingConventions() {
  console.log('\nAnalyzing Naming Convention Consistency...');
  
  const namingConventions = {
    controllers: {
      glob: 'controllers/*.js',
      regex: /^[A-Z][a-zA-Z0-9]*Controller\.js$/,
      description: 'PascalCase ending with Controller.js'
    },
    models: {
      glob: 'models/*.js',
      regex: /^[A-Z][a-zA-Z0-9]*\.js$/,
      description: 'PascalCase.js'
    },
    routes: {
      glob: 'routes/*.js',
      regex: /^[a-z][a-zA-Z0-9]*Route\.js$|^index\.js$|^swaggerConfig\.js$/,
      description: 'camelCase ending with Route.js (or index.js/swaggerConfig.js)'
    },
    middlewares: {
      glob: 'middlewares/*.js',
      regex: /^[a-z][a-zA-Z0-9]*\.js$/,
      description: 'camelCase.js'
    },
    utils: {
      glob: 'utils/*.js',
      regex: /^[a-z][a-zA-Z0-9]*\.js$/,
      description: 'camelCase.js'
    },
    clientJs: {
      glob: 'public/javascripts/*.js',
      regex: /^[a-z][a-zA-Z0-9]*\.js$/,
      description: 'camelCase.js'
    }
  };
  
  const results = {
    componentTypes: {},
    overall: {
      totalFiles: 0,
      conformingFiles: 0,
      score: 0
    }
  };
  
  // Analyze each component type
  Object.entries(namingConventions).forEach(([typeName, convention]) => {
    const files = globSync(convention.glob);
    
    results.componentTypes[typeName] = {
      description: convention.description,
      totalFiles: 0,
      conformingFiles: 0,
      nonConforming: [],
      score: 0
    };
    
    // Check each file
    files.forEach(file => {
      const basename = path.basename(file);
      results.componentTypes[typeName].totalFiles++;
      results.overall.totalFiles++;
      
      const conforms = convention.regex.test(basename);
      if (conforms) {
        results.componentTypes[typeName].conformingFiles++;
        results.overall.conformingFiles++;
      } else {
        results.componentTypes[typeName].nonConforming.push(basename);
      }
    });
    
    // Calculate score
    results.componentTypes[typeName].score = results.componentTypes[typeName].totalFiles > 0
      ? (results.componentTypes[typeName].conformingFiles / results.componentTypes[typeName].totalFiles) * 100
      : 0;
  });
  
  // Calculate overall score
  results.overall.score = results.overall.totalFiles > 0
    ? (results.overall.conformingFiles / results.overall.totalFiles) * 100
    : 0;
  
  // Print summary
  console.log(`Overall Naming Convention Consistency Score: ${results.overall.score.toFixed(2)}%`);
  Object.entries(results.componentTypes).forEach(([typeName, data]) => {
    console.log(`- ${typeName} (${data.description}): ${data.score.toFixed(2)}% (${data.conformingFiles}/${data.totalFiles})`);
    if (data.nonConforming.length > 0) {
      console.log(`  Non-conforming: ${data.nonConforming.join(', ')}`);
    }
  });
  
  // Save results
  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'naming-convention-consistency.json'),
    JSON.stringify(results, null, 2)
  );
  
  return results;
}

// -------------------------------------------------------------------------------
// COMBINED REPORT
// -------------------------------------------------------------------------------

function generateCombinedReport(results) {
  console.log('\nGenerating combined conceptual integrity report...');
  
  const overallScore = (
    results.componentConsistency.overall.score +
    results.interfaceConsistency.overall.score +
    results.errorHandling.score +
    results.namingConventions.overall.score
  ) / 4;
  
  const report = {
    date: new Date().toISOString(),
    overallConceptualIntegrityScore: overallScore,
    dimensions: {
      patternApplicationUniformity: {
        score: results.componentConsistency.overall.score,
        details: results.componentConsistency
      },
      apiInterfaceContractUniformity: {
        score: results.interfaceConsistency.overall.score,
        details: results.interfaceConsistency
      },
      errorHandlingConsistency: {
        score: results.errorHandling.score,
        details: results.errorHandling
      },
      namingConventionConsistency: {
        score: results.namingConventions.overall.score,
        details: results.namingConventions
      }
    }
  };
  
  // Save complete report
  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'conceptual-integrity-report.json'),
    JSON.stringify(report, null, 2)
  );
  
  // Generate a markdown report for easier viewing
  const markdown = generateMarkdownReport(report);
  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'conceptual-integrity-report.md'),
    markdown
  );
  
  console.log(`\nOverall Conceptual Integrity Score: ${overallScore.toFixed(2)}%`);
  console.log('\nReport saved to:');
  console.log(`- ${path.join(OUTPUT_DIR, 'conceptual-integrity-report.json')}`);
  console.log(`- ${path.join(OUTPUT_DIR, 'conceptual-integrity-report.md')}`);
  
  return report;
}

function generateMarkdownReport(report) {
  const getStatusEmoji = (score) => {
    if (score >= 90) return '✅ Excellent';
    if (score >= 75) return '✓ Good';
    if (score >= 60) return '⚠️ Needs Improvement';
    return '❌ Critical';
  };
  
  let markdown = `# Conceptual Integrity Report\n\n`;
  markdown += `**Date:** ${new Date(report.date).toLocaleDateString()}\n\n`;
  markdown += `## Overall Score: ${report.overallConceptualIntegrityScore.toFixed(2)}% ${getStatusEmoji(report.overallConceptualIntegrityScore)}\n\n`;
  
  markdown += `## Dimensions\n\n`;
  markdown += `| Dimension | Score | Status |\n`;
  markdown += `|-----------|-------|--------|\n`;
  
  const dimensions = {
    patternApplicationUniformity: 'Pattern Application Uniformity',
    apiInterfaceContractUniformity: 'API/Interface Contract Uniformity',
    errorHandlingConsistency: 'Error Handling Consistency',
    namingConventionConsistency: 'Naming Convention Consistency'
  };
  
  Object.entries(dimensions).forEach(([key, name]) => {
    const score = report.dimensions[key].score;
    markdown += `| ${name} | ${score.toFixed(2)}% | ${getStatusEmoji(score)} |\n`;
  });
  
  markdown += `\n## Detailed Analysis\n\n`;
  
  // Pattern Application Uniformity details
  markdown += `### 1. Pattern Application Uniformity\n\n`;
  markdown += `This measures whether similar components follow consistent implementation patterns.\n\n`;
  
  const componentTypes = report.dimensions.patternApplicationUniformity.details.componentTypes;
  markdown += `| Component Type | Score | Status |\n`;
  markdown += `|---------------|-------|--------|\n`;
  
  Object.entries(componentTypes).forEach(([typeName, data]) => {
    markdown += `| ${typeName} | ${data.score.toFixed(2)}% | ${getStatusEmoji(data.score)} |\n`;
  });
  
  // API/Interface Contract Uniformity details
  markdown += `\n### 2. API/Interface Contract Uniformity\n\n`;
  markdown += `This measures whether your system's interfaces follow consistent patterns.\n\n`;
  
  const interfaceTypes = report.dimensions.apiInterfaceContractUniformity.details.interfaceTypes;
  markdown += `| Interface Type | Score | Status |\n`;
  markdown += `|---------------|-------|--------|\n`;
  
  Object.entries(interfaceTypes).forEach(([typeName, data]) => {
    markdown += `| ${typeName} | ${data.score.toFixed(2)}% | ${getStatusEmoji(data.score)} |\n`;
  });
  
  // Error Handling Consistency details
  markdown += `\n### 3. Error Handling Consistency\n\n`;
  markdown += `This measures how consistently errors are handled across the system.\n\n`;
  
  const errorPatterns = report.dimensions.errorHandlingConsistency.details.patterns;
  markdown += `| Pattern | Score | Status |\n`;
  markdown += `|---------|-------|--------|\n`;
  
  Object.entries(errorPatterns).forEach(([patternName, data]) => {
    markdown += `| ${patternName} | ${data.score.toFixed(2)}% | ${getStatusEmoji(data.score)} |\n`;
  });
  
  // Naming Convention Consistency details
  markdown += `\n### 4. Naming Convention Consistency\n\n`;
  markdown += `This measures how consistently naming conventions are followed across the system.\n\n`;
  
  const componentTypesNaming = report.dimensions.namingConventionConsistency.details.componentTypes;
  markdown += `| Component Type | Convention | Score | Status |\n`;
  markdown += `|---------------|------------|-------|--------|\n`;
  
  Object.entries(componentTypesNaming).forEach(([typeName, data]) => {
    markdown += `| ${typeName} | ${data.description} | ${data.score.toFixed(2)}% | ${getStatusEmoji(data.score)} |\n`;
  });
  
  // Improvement recommendations
  markdown += `\n## Improvement Recommendations\n\n`;
  
  // Find the lowest scoring patterns in each dimension
  let improvements = [];
  
  // Component patterns
  Object.entries(componentTypes).forEach(([typeName, typeData]) => {
    Object.entries(typeData.patterns).forEach(([patternName, patternData]) => {
      if (patternData.score < 75 && patternData.required) {
        improvements.push(`- Improve **${patternName}** consistency in **${typeName}** (${patternData.score.toFixed(2)}%)`);
      }
    });
  });
  
  // Interface patterns
  Object.entries(interfaceTypes).forEach(([typeName, typeData]) => {
    Object.entries(typeData.patterns).forEach(([patternName, patternData]) => {
      if (patternData.score < 75 && patternData.required) {
        improvements.push(`- Standardize **${patternName}** in **${typeName}** interfaces (${patternData.score.toFixed(2)}%)`);
      }
    });
  });
  
  // Error handling patterns
  Object.entries(errorPatterns).forEach(([patternName, patternData]) => {
    if (patternData.score < 75 && patternData.required) {
      improvements.push(`- Ensure consistent **${patternName}** across the system (${patternData.score.toFixed(2)}%)`);
    }
  });
  
  // Naming conventions
  Object.entries(componentTypesNaming).forEach(([typeName, typeData]) => {
    if (typeData.score < 75) {
      improvements.push(`- Fix naming convention issues in **${typeName}** (${typeData.score.toFixed(2)}%)`);
      if (typeData.nonConforming.length > 0) {
        improvements.push(`  - Non-conforming files: ${typeData.nonConforming.join(', ')}`);
      }
    }
  });
  
  if (improvements.length > 0) {
    markdown += improvements.join('\n');
  } else {
    markdown += `All aspects of conceptual integrity are in good standing! Continue maintaining the current patterns and conventions.`;
  }
  
  return markdown;
}

// -------------------------------------------------------------------------------
// MAIN EXECUTION
// -------------------------------------------------------------------------------

try {
  // Run all analyzers
  const componentConsistency = analyzeComponentConsistency();
  const interfaceConsistency = analyzeInterfaceConsistency();
  const errorHandling = analyzeErrorHandlingConsistency();
  const namingConventions = analyzeNamingConventions();
  
  // Generate combined report
  generateCombinedReport({
    componentConsistency,
    interfaceConsistency,
    errorHandling,
    namingConventions
  });
  
} catch (error) {
  console.error('Error running conceptual integrity analysis:', error);
  process.exit(1);
} 