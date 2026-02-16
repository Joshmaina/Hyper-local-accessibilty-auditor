/**
 * Main Application Module
 * 
 * Orchestrates the UI and integrates all auditing modules
 */

class AccessibilityAuditorApp {
    constructor() {
        this.auditor = new AccessibilityAuditor();
        this.api = new AccessibilityAPI();
        this.exporter = ReportExporter;
        this.currentReport = null;
        this.selectedFile = null;

        this.initializeElements();
        this.attachEventListeners();
    }

    /**
     * Initialize DOM elements
     */
    initializeElements() {
        this.elements = {
            htmlUpload: document.getElementById('htmlUpload'),
            scanBtn: document.getElementById('scanBtn'),
            downloadBtn: document.getElementById('downloadBtn'),
            resetBtn: document.getElementById('resetBtn'),
            fileInfo: document.getElementById('fileInfo'),
            loadingState: document.getElementById('loadingState'),
            errorMessage: document.getElementById('errorMessage'),
            resultsDashboard: document.getElementById('resultsDashboard'),
            auditLog: document.getElementById('auditLog'),
            // Cards
            altCard: document.getElementById('altCard'),
            contrastCard: document.getElementById('contrastCard'),
            readabilityCard: document.getElementById('readabilityCard'),
            semanticCard: document.getElementById('semanticCard'),
            formCard: document.getElementById('formCard'),
            headingCard: document.getElementById('headingCard'),
            // Stats
            overallScore: document.getElementById('overallScore'),
            issuesCount: document.getElementById('issuesCount'),
            criticalCount: document.getElementById('criticalCount')
        };
    }

    /**
     * Attach event listeners
     */
    attachEventListeners() {
        this.elements.htmlUpload.addEventListener('change', (e) => this.handleFileSelect(e));
        this.elements.scanBtn.addEventListener('click', () => this.handleScan());
        this.elements.downloadBtn.addEventListener('click', () => this.handleDownload());
        this.elements.resetBtn.addEventListener('click', () => this.handleReset());

        // Drag and drop support
        document.addEventListener('dragover', (e) => e.preventDefault());
        document.addEventListener('drop', (e) => {
            e.preventDefault();
            if (e.dataTransfer.files.length > 0) {
                this.elements.htmlUpload.files = e.dataTransfer.files;
                this.handleFileSelect();
            }
        });
    }

    /**
     * Handle file selection
     */
    handleFileSelect(event) {
        const files = event?.target?.files || this.elements.htmlUpload.files;
        
        if (!files || files.length === 0) {
            this.showError('No file selected');
            this.elements.scanBtn.disabled = true;
            return;
        }

        this.selectedFile = files[0];

        // Validate file
        if (!this.selectedFile.name.endsWith('.html')) {
            this.showError('Please select an HTML file (.html extension)');
            this.elements.scanBtn.disabled = true;
            return;
        }

        // Display file info
        this.elements.fileInfo.innerHTML = `
            <strong>File:</strong> ${this.selectedFile.name}<br>
            <strong>Size:</strong> ${(this.selectedFile.size / 1024).toFixed(2)} KB<br>
            <strong>Ready to scan</strong>
        `;

        this.elements.scanBtn.disabled = false;
        this.clearError();
    }

    /**
     * Handle scan button click
     */
    async handleScan() {
        if (!this.selectedFile) {
            this.showError('Please select a file first');
            return;
        }

        try {
            this.setLoading(true);
            this.clearError();

            // Read file
            const htmlContent = await this.readFile(this.selectedFile);

            // Run audit
            this.currentReport = await this.auditor.audit(htmlContent);

            // Save to localStorage
            this.exporter.saveToLocalStorage(this.currentReport);

            // Display results
            this.displayResults();

        } catch (error) {
            console.error('Scan error:', error);
            this.showError(`Scan failed: ${error.message}`);
        } finally {
            this.setLoading(false);
        }
    }

    /**
     * Read file content
     */
    readFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                try {
                    const content = e.target.result;
                    if (!content) {
                        reject(new Error('File is empty'));
                    }
                    resolve(content);
                } catch (error) {
                    reject(error);
                }
            };

            reader.onerror = () => {
                reject(new Error('Failed to read file'));
            };

            reader.readAsText(file);
        });
    }

    /**
     * Display audit results
     */
    displayResults() {
        if (!this.currentReport) return;

        // Show dashboard
        this.elements.resultsDashboard.classList.remove('hidden');

        // Update overall stats
        this.elements.overallScore.textContent = this.currentReport.overallScore;
        this.elements.issuesCount.textContent = this.currentReport.summary.totalIssues;
        this.elements.criticalCount.textContent = this.currentReport.summary.criticalIssues;

        // Update cards
        this.updateCard(
            'alt',
            this.currentReport.results.altText,
            'Alt Text Analysis'
        );
        this.updateCard(
            'contrast',
            this.currentReport.results.contrast,
            'Contrast Ratio'
        );
        this.updateCard(
            'readability',
            this.currentReport.results.readability,
            'Readability Score'
        );
        this.updateCard(
            'semantic',
            this.currentReport.results.semantic,
            'Semantic HTML'
        );
        this.updateCard(
            'form',
            this.currentReport.results.forms,
            'Form Labels'
        );
        this.updateCard(
            'heading',
            this.currentReport.results.headings,
            'Heading Structure'
        );

        // Update audit log
        this.updateAuditLog();

        // Scroll to results
        setTimeout(() => {
            this.elements.resultsDashboard.scrollIntoView({ behavior: 'smooth' });
        }, 100);
    }

    /**
     * Update a result card
     */
    updateCard(cardId, result, title) {
        const card = this.elements[`${cardId}Card`];
        if (!card) return;

        const status = result.status || 'pending';
        const score = result.score !== undefined ? result.score : '--';

        // Update header
        const badge = card.querySelector('.card-badge');
        badge.textContent = status.toUpperCase();
        badge.className = `card-badge ${status}`;

        // Update body
        const body = card.querySelector('.card-body');
        body.innerHTML = `
            <div class="card-stat">${score}%</div>
            <p class="card-status">${result.detail || result.summary || ''}</p>
        `;

        // Update card color
        card.classList.remove('pass', 'fail', 'warning');
        card.classList.add(status);

        // Update details if available
        const details = card.querySelector('.card-details');
        if (result.issues && result.issues.length > 0) {
            let detailsHtml = '';
            result.issues.slice(0, 5).forEach(issue => {
                detailsHtml += `<div class="detail-item"><p class="detail-value">${this.escapeHtml(issue)}</p></div>`;
            });

            if (result.issues.length > 5) {
                detailsHtml += `<p style="font-size: 0.875rem; color: #999; margin-top: 10px;">
                    ...and ${result.issues.length - 5} more issues
                </p>`;
            }

            details.innerHTML = detailsHtml;
            details.classList.remove('hidden');
        }
    }

    /**
     * Update audit log
     */
    updateAuditLog() {
        const issues = this.currentReport.summary.issues;
        let html = '';

        issues.forEach((issue, index) => {
            html += `<div class="audit-log-entry">[${index + 1}] ${this.escapeHtml(issue)}</div>`;
        });

        if (issues.length === 0) {
            html = '<div class="audit-log-entry">No issues found!</div>';
        }

        this.elements.auditLog.innerHTML = html;
    }

    /**
     * Handle download
     */
    handleDownload() {
        if (!this.currentReport) {
            this.showError('No report to download. Run a scan first.');
            return;
        }

        // Show download options (simplified - default to JSON)
        try {
            const timestamp = new Date().toISOString().split('T')[0];
            this.exporter.exportJSON(
                this.currentReport,
                `accessibility-report-${timestamp}.json`
            );
        } catch (error) {
            this.showError(`Download failed: ${error.message}`);
        }
    }

    /**
     * Handle reset
     */
    handleReset() {
        this.elements.htmlUpload.value = '';
        this.elements.fileInfo.innerHTML = '';
        this.elements.scanBtn.disabled = true;
        this.elements.resultsDashboard.classList.add('hidden');
        this.clearError();
        this.selectedFile = null;
        this.currentReport = null;
    }

    /**
     * Show loading state
     */
    setLoading(isLoading) {
        if (isLoading) {
            this.elements.loadingState.classList.remove('hidden');
            this.elements.scanBtn.disabled = true;
        } else {
            this.elements.loadingState.classList.add('hidden');
            this.elements.scanBtn.disabled = this.selectedFile === null;
        }
    }

    /**
     * Show error message
     */
    showError(message) {
        this.elements.errorMessage.textContent = message;
        this.elements.errorMessage.classList.remove('hidden');
    }

    /**
     * Clear error message
     */
    clearError() {
        this.elements.errorMessage.textContent = '';
        this.elements.errorMessage.classList.add('hidden');
    }

    /**
     * Escape HTML entities
     */
    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return String(text).replace(/[&<>"']/g, m => map[m]);
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new AccessibilityAuditorApp();
    console.log('Accessibility Auditor initialized');
});
