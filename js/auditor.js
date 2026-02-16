/**
 * Main Auditor Module
 * 
 * Orchestrates all accessibility checks and generates a comprehensive report.
 */

class AccessibilityAuditor {
    constructor() {
        this.report = null;
        this.runners = [];
    }

    /**
     * Run complete accessibility audit
     * @param {string} htmlContent - HTML file content
     * @returns {Object} Complete audit report
     */
    async audit(htmlContent) {
        try {
            // Parse HTML
            const doc = this.parseHTML(htmlContent);
            if (!doc) {
                throw new Error('Failed to parse HTML content');
            }

            // Initialize checkers
            const contrastChecker = new ContrastChecker();
            const readabilityChecker = new ReadabilityChecker();
            const altTextChecker = new AltTextChecker();

            // Run checks
            const contrastResults = contrastChecker.analyze(doc);
            const readabilityResults = readabilityChecker.analyze(doc);
            const altTextResults = altTextChecker.analyze(doc);

            // Additional checks
            const semanticResults = this.checkSemanticHTML(doc);
            const formResults = this.checkFormLabels(doc);
            const headingResults = this.checkHeadingStructure(doc);

            // Compile report
            this.report = {
                timestamp: new Date().toISOString(),
                htmlSize: htmlContent.length,
                overallScore: this.calculateOverallScore(
                    contrastResults,
                    readabilityResults,
                    altTextResults,
                    semanticResults,
                    formResults,
                    headingResults
                ),
                results: {
                    contrast: contrastChecker.getFormattedResults(),
                    readability: readabilityChecker.getFormattedResults(),
                    altText: altTextChecker.getFormattedResults(),
                    semantic: semanticResults,
                    forms: formResults,
                    headings: headingResults
                },
                summary: this.generateSummary(
                    contrastResults,
                    readabilityResults,
                    altTextResults,
                    semanticResults,
                    formResults,
                    headingResults
                ),
                recommendations: this.generateRecommendations(
                    contrastResults,
                    readabilityResults,
                    altTextResults,
                    semanticResults,
                    formResults,
                    headingResults
                )
            };

            return this.report;

        } catch (error) {
            console.error('Audit error:', error);
            throw new Error(`Audit failed: ${error.message}`);
        }
    }

    /**
     * Parse HTML content
     * @param {string} html - HTML content
     * @returns {Document|null} Parsed document
     */
    parseHTML(html) {
        try {
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');
            
            // Check for parsing errors
            if (doc.body && doc.body.innerHTML.includes('<parsererror')) {
                return null;
            }

            return doc;
        } catch (error) {
            console.error('Parse error:', error);
            return null;
        }
    }

    /**
     * Check semantic HTML structure
     * @param {Document} doc - Parsed document
     * @returns {Object} Analysis results
     */
    checkSemanticHTML(doc) {
        const issues = [];
        const elements = {
            main: doc.querySelectorAll('main').length,
            nav: doc.querySelectorAll('nav').length,
            header: doc.querySelectorAll('header').length,
            footer: doc.querySelectorAll('footer').length,
            article: doc.querySelectorAll('article').length,
            aside: doc.querySelectorAll('aside').length,
            section: doc.querySelectorAll('section').length,
            button: doc.querySelectorAll('button').length,
            divAsButton: 0
        };

        // Check for divs used as buttons
        const divs = doc.querySelectorAll('div[onclick], div[role="button"]');
        elements.divAsButton = divs.length;

        if (elements.divAsButton > 0) {
            issues.push(`${elements.divAsButton} div elements used as buttons. Consider using <button> tags.`);
        }

        if (elements.main === 0) {
            issues.push('No <main> element found. Use <main> to identify main content.');
        }

        if (elements.nav === 0) {
            issues.push('No <nav> element found. Use <nav> for navigation areas.');
        }

        const score = Math.max(0, 100 - (issues.length * 15));
        const status = issues.length === 0 ? 'pass' : (issues.length <= 2 ? 'warning' : 'fail');

        return {
            status,
            score,
            summary: `${Object.values(elements).reduce((a, b) => a + b, 0)} semantic elements found`,
            elements,
            issues,
            recommendations: [
                'Use semantic HTML elements (main, nav, header, footer, article, section)',
                'Use button elements instead of divs with click handlers',
                'Properly structure document with heading hierarchy'
            ]
        };
    }

    /**
     * Check form labels
     * @param {Document} doc - Parsed document
     * @returns {Object} Analysis results
     */
    checkFormLabels(doc) {
        const inputs = doc.querySelectorAll('input, textarea, select');
        const issues = [];
        let properlyLabeled = 0;

        inputs.forEach((input, index) => {
            const id = input.getAttribute('id');
            const ariaLabel = input.getAttribute('aria-label');
            const title = input.getAttribute('title');
            const name = input.getAttribute('name');

            let hasLabel = false;

            // Check for label element
            if (id) {
                const label = doc.querySelector(`label[for="${id}"]`);
                if (label && label.textContent.trim()) {
                    hasLabel = true;
                }
            }

            // Check for aria-label
            if (ariaLabel && ariaLabel.trim()) {
                hasLabel = true;
            }

            // Check for title attribute
            if (title && title.trim()) {
                hasLabel = true;
            }

            if (hasLabel) {
                properlyLabeled++;
            } else {
                if (issues.length < 5) {
                    issues.push(`Input without label: ${name || `field ${index + 1}`}`);
                }
            }
        });

        const score = inputs.length === 0 ? 100 : Math.round((properlyLabeled / inputs.length) * 100);
        const status = score >= 80 ? 'pass' : score >= 60 ? 'warning' : 'fail';

        return {
            status,
            score,
            summary: `${inputs.length} form input(s) found`,
            stats: {
                total: inputs.length,
                properlyLabeled,
                missing: inputs.length - properlyLabeled
            },
            issues,
            recommendations: [
                'All inputs should have associated labels',
                'Use <label> elements with for attribute matching input id',
                'Or use aria-label for icon-only inputs'
            ]
        };
    }

    /**
     * Check heading structure
     * @param {Document} doc - Parsed document
     * @returns {Object} Analysis results
     */
    checkHeadingStructure(doc) {
        const headings = doc.querySelectorAll('h1, h2, h3, h4, h5, h6');
        const issues = [];
        const headingLevels = {};
        let lastLevel = 0;

        headings.forEach((heading) => {
            const level = parseInt(heading.tagName[1], 10);
            headingLevels[level] = (headingLevels[level] || 0) + 1;

            // Check for proper hierarchy
            if (level - lastLevel > 1) {
                issues.push(
                    `Heading hierarchy skipped: jumped from H${lastLevel} to H${level}`
                );
            }
            lastLevel = level;
        });

        if (headingLevels[1] === 0) {
            issues.push('No H1 element found. All pages should have exactly one H1.');
        } else if (headingLevels[1] > 1) {
            issues.push(`Multiple H1 elements (${headingLevels[1]}) found. Use only one H1 per page.`);
        }

        const score = Math.max(0, 100 - (issues.length * 20));
        const status = issues.length === 0 ? 'pass' : (issues.length <= 1 ? 'warning' : 'fail');

        return {
            status,
            score,
            summary: `${headings.length} heading(s) found`,
            headingLevels,
            issues,
            recommendations: [
                'Use one H1 per page',
                'Maintain proper heading hierarchy (H1 → H2 → H3, etc.)',
                'Do not skip heading levels',
                'Use headings to structure content, not for styling'
            ]
        };
    }

    /**
     * Calculate overall accessibility score
     * @returns {number} Overall score (0-100)
     */
    calculateOverallScore(contrast, readability, altText, semantic, forms, headings) {
        const scores = [
            contrast.score || 0,
            readability.score || 0,
            altText.score || 0,
            semantic.score || 0,
            forms.score || 0,
            headings.score || 0
        ];

        const average = scores.reduce((a, b) => a + b, 0) / scores.length;
        return Math.round(average);
    }

    /**
     * Generate audit summary
     * @returns {Object} Summary data
     */
    generateSummary(contrast, readability, altText, semantic, forms, headings) {
        const allIssues = [
            ...contrast.issues || [],
            ...readability.issues || [],
            ...altText.issues || [],
            ...semantic.issues || [],
            ...forms.issues || [],
            ...headings.issues || []
        ];

        return {
            totalIssues: allIssues.length,
            criticalIssues: allIssues.filter(i => 
                i.toLowerCase().includes('missing') || 
                i.toLowerCase().includes('fail')
            ).length,
            issues: allIssues.slice(0, 15)
        };
    }

    /**
     * Generate recommendations
     * @returns {Array} Prioritized recommendations
     */
    generateRecommendations(...results) {
        const recommendations = [];

        results.forEach(result => {
            if (result && result.recommendations) {
                recommendations.push(...result.recommendations);
            }
        });

        // Remove duplicates
        return [...new Set(recommendations)].slice(0, 10);
    }

    /**
     * Export report
     * @returns {Object} Complete report
     */
    getReport() {
        return this.report;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AccessibilityAuditor;
}
