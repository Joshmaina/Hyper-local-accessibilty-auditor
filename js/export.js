/**
 * Export Module
 * 
 * Exports audit reports in multiple formats:
 * - JSON
 * - CSV
 * - HTML
 */

class ReportExporter {
    /**
     * Export report as JSON
     * @param {Object} report - The audit report
     * @param {string} filename - Output filename
     */
    static exportJSON(report, filename = 'accessibility-report.json') {
        try {
            const json = JSON.stringify(report, null, 2);
            this.downloadFile(json, filename, 'application/json');
        } catch (error) {
            console.error('JSON export error:', error);
            throw new Error('Failed to export JSON report');
        }
    }

    /**
     * Export report as CSV
     * @param {Object} report - The audit report
     * @param {string} filename - Output filename
     */
    static exportCSV(report, filename = 'accessibility-report.csv') {
        try {
            let csv = 'Accessibility Audit Report\n';
            csv += `Generated: ${report.timestamp}\n\n`;

            // Overall score
            csv += 'OVERALL SCORE\n';
            csv += `Score,${report.overallScore}\n\n`;

            // Results by category
            csv += 'CATEGORY,STATUS,SCORE,ISSUES\n';
            
            if (report.results.contrast) {
                csv += `Contrast,${report.results.contrast.status},${report.results.contrast.score},`;
                csv += `"${report.results.contrast.detail}"\n`;
            }

            if (report.results.readability) {
                csv += `Readability,${report.results.readability.status},${report.results.readability.score},`;
                csv += `"${report.results.readability.detail}"\n`;
            }

            if (report.results.altText) {
                csv += `Alt Text,${report.results.altText.status},${report.results.altText.score},`;
                csv += `"${report.results.altText.detail}"\n`;
            }

            if (report.results.semantic) {
                csv += `Semantic HTML,${report.results.semantic.status},${report.results.semantic.score},`;
                csv += `"${report.results.semantic.summary}"\n`;
            }

            if (report.results.forms) {
                csv += `Forms,${report.results.forms.status},${report.results.forms.score},`;
                csv += `"${report.results.forms.summary}"\n`;
            }

            if (report.results.headings) {
                csv += `Headings,${report.results.headings.status},${report.results.headings.score},`;
                csv += `"${report.results.headings.summary}"\n`;
            }

            csv += '\nISSUES\n';
            csv += 'Issue\n';
            report.summary.issues.forEach(issue => {
                csv += `"${issue}"\n`;
            });

            csv += '\nRECOMMENDATIONS\n';
            csv += 'Recommendation\n';
            report.recommendations.forEach(rec => {
                csv += `"${rec}"\n`;
            });

            this.downloadFile(csv, filename, 'text/csv');
        } catch (error) {
            console.error('CSV export error:', error);
            throw new Error('Failed to export CSV report');
        }
    }

    /**
     * Export report as HTML
     * @param {Object} report - The audit report
     * @param {string} filename - Output filename
     */
    static exportHTML(report, filename = 'accessibility-report.html') {
        try {
            const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Accessibility Audit Report</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
            background: #f5f5f5;
        }
        header {
            background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
            color: white;
            padding: 30px;
            border-radius: 8px;
            margin-bottom: 30px;
        }
        h1, h2, h3 { margin-top: 20px; margin-bottom: 10px; }
        h2 { border-bottom: 2px solid #2563eb; padding-bottom: 10px; }
        .score-box {
            font-size: 48px;
            font-weight: bold;
            text-align: center;
            padding: 20px;
            background: white;
            border-radius: 8px;
            margin: 20px 0;
            color: #2563eb;
        }
        .results-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin: 20px 0;
        }
        .result-card {
            background: white;
            padding: 20px;
            border-radius: 8px;
            border-left: 4px solid #2563eb;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .result-card.pass { border-left-color: #10b981; }
        .result-card.fail { border-left-color: #ef4444; }
        .result-card.warning { border-left-color: #f59e0b; }
        .badge {
            display: inline-block;
            padding: 5px 10px;
            border-radius: 4px;
            font-size: 12px;
            font-weight: bold;
            margin: 10px 0;
        }
        .badge.pass { background: #d1fae5; color: #065f46; }
        .badge.fail { background: #fee2e2; color: #991b1b; }
        .badge.warning { background: #fef3c7; color: #92400e; }
        .issue {
            background: #ffe5e5;
            border-left: 3px solid #ef4444;
            padding: 10px;
            margin: 10px 0;
            border-radius: 4px;
        }
        .recommendation {
            background: #e0f2fe;
            border-left: 3px solid #2563eb;
            padding: 10px;
            margin: 10px 0;
            border-radius: 4px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
        }
        th, td {
            padding: 12px;
            text-align: left;
            border-bottom: 1px solid #ddd;
        }
        th { background: #f5f5f5; font-weight: bold; }
        .metric {
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            border-bottom: 1px solid #eee;
        }
        footer {
            text-align: center;
            color: #999;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
        }
        @media print {
            body { background: white; }
            .result-card { page-break-inside: avoid; }
        }
    </style>
</head>
<body>
    <header>
        <h1>Accessibility Audit Report</h1>
        <p>Generated: ${new Date(report.timestamp).toLocaleString()}</p>
    </header>

    <div class="score-box">
        Overall Score: ${report.overallScore}/100
    </div>

    <h2>Summary</h2>
    <div class="results-grid">
        <div class="result-card">
            <h3>Total Issues</h3>
            <p style="font-size: 24px; font-weight: bold; color: #ef4444;">
                ${report.summary.totalIssues}
            </p>
        </div>
        <div class="result-card">
            <h3>Critical Issues</h3>
            <p style="font-size: 24px; font-weight: bold; color: #f59e0b;">
                ${report.summary.criticalIssues}
            </p>
        </div>
    </div>

    <h2>Category Results</h2>
    <div class="results-grid">
        ${this.renderResultCard(report.results.contrast, 'Contrast')}
        ${this.renderResultCard(report.results.readability, 'Readability')}
        ${this.renderResultCard(report.results.altText, 'Alt Text')}
        ${this.renderResultCard(report.results.semantic, 'Semantic HTML')}
        ${this.renderResultCard(report.results.forms, 'Forms')}
        ${this.renderResultCard(report.results.headings, 'Headings')}
    </div>

    <h2>Issues Found</h2>
    ${report.summary.issues.map(issue => 
        `<div class="issue">${this.escapeHtml(issue)}</div>`
    ).join('')}

    <h2>Recommendations</h2>
    ${report.recommendations.map(rec => 
        `<div class="recommendation">${this.escapeHtml(rec)}</div>`
    ).join('')}

    <footer>
        <p>Report generated by Accessibility Auditor</p>
        <p>For more information on accessibility guidelines, visit <a href="https://www.w3.org/WAI/WCAG21/quickref/">WCAG 2.1 Guidelines</a></p>
    </footer>
</body>
</html>
            `;

            this.downloadFile(html, filename, 'text/html');
        } catch (error) {
            console.error('HTML export error:', error);
            throw new Error('Failed to export HTML report');
        }
    }

    /**
     * Render a result card in HTML
     * @private
     */
    static renderResultCard(result, title) {
        if (!result) return '';

        const status = result.status || 'pending';
        const score = result.score !== undefined ? result.score : '--';
        const detail = result.detail || result.summary || '';

        return `
            <div class="result-card ${status}">
                <h3>${title}</h3>
                <span class="badge ${status}">${status.toUpperCase()}</span>
                <p style="font-size: 20px; font-weight: bold; color: #2563eb; margin: 10px 0;">
                    ${score}%
                </p>
                <p>${this.escapeHtml(detail)}</p>
            </div>
        `;
    }

    /**
     * Escape HTML entities
     * @private
     */
    static escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }

    /**
     * Download file
     * @private
     */
    static downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    /**
     * Save report to localStorage
     * @param {Object} report - The audit report
     * @param {string} key - Storage key
     */
    static saveToLocalStorage(report, key = 'lastAuditReport') {
        try {
            localStorage.setItem(key, JSON.stringify(report));
            return true;
        } catch (error) {
            console.error('localStorage save error:', error);
            return false;
        }
    }

    /**
     * Load report from localStorage
     * @param {string} key - Storage key
     * @returns {Object|null} Stored report or null
     */
    static loadFromLocalStorage(key = 'lastAuditReport') {
        try {
            const stored = localStorage.getItem(key);
            return stored ? JSON.parse(stored) : null;
        } catch (error) {
            console.error('localStorage load error:', error);
            return null;
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ReportExporter;
}
