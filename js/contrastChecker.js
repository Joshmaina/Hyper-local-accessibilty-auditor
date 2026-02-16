/**
 * Contrast Checker Module
 * 
 * Analyzes text and background color contrast ratios according to WCAG standards.
 * WCAG AA: 4.5:1 for normal text, 3:1 for large text
 * WCAG AAA: 7:1 for normal text, 4.5:1 for large text
 */

class ContrastChecker {
    constructor() {
        this.results = {
            passCount: 0,
            failCount: 0,
            issues: [],
            wcagLevel: 'A'
        };
    }

    /**
     * Analyze contrast ratios in a DOM document
     * @param {Document} doc - The parsed HTML document
     * @returns {Object} Analysis results
     */
    analyze(doc) {
        this.results = {
            passCount: 0,
            failCount: 0,
            issues: [],
            wcagLevel: 'A',
            score: 0
        };

        try {
            const elements = doc.querySelectorAll('*');
            
            elements.forEach((element) => {
                if (this.isTextElement(element)) {
                    const result = this.checkElementContrast(element);
                    if (result) {
                        if (result.pass) {
                            this.results.passCount++;
                        } else {
                            this.results.failCount++;
                            this.results.issues.push(result);
                        }
                    }
                }
            });

            // Calculate WCAG level
            if (this.results.failCount === 0) {
                this.results.wcagLevel = 'AAA';
            } else if (this.results.failCount <= this.results.passCount * 0.1) {
                this.results.wcagLevel = 'AA';
            }

            // Calculate score (0-100)
            const total = this.results.passCount + this.results.failCount;
            this.results.score = total > 0 ? Math.round((this.results.passCount / total) * 100) : 100;

        } catch (error) {
            console.error('Contrast check error:', error);
            this.results.errors = error.message;
        }

        return this.results;
    }

    /**
     * Check if element contains text
     * @param {Element} element - DOM element
     * @returns {boolean}
     */
    isTextElement(element) {
        if (element.children.length === 0 && element.textContent.trim().length === 0) {
            return false;
        }

        const style = window.getComputedStyle ? window.getComputedStyle(element) : {};
        const display = style.display || '';
        const visibility = style.visibility || 'visible';

        // Skip hidden or non-rendered elements
        if (display === 'none' || visibility === 'hidden') {
            return false;
        }

        // Skip script and style elements
        if (['script', 'style', 'meta', 'title', 'noscript'].includes(element.tagName.toLowerCase())) {
            return false;
        }

        return true;
    }

    /**
     * Check contrast ratio for a specific element
     * @param {Element} element - DOM element
     * @returns {Object|null} Contrast analysis result
     */
    checkElementContrast(element) {
        try {
            // Get computed styles
            const computedStyle = window.getComputedStyle(element);
            const bgColor = this.parseColor(computedStyle.backgroundColor);
            const textColor = this.parseColor(computedStyle.color);

            if (!bgColor || !textColor) {
                return null;
            }

            const fontSize = parseFloat(computedStyle.fontSize);
            const fontWeight = computedStyle.fontWeight;
            const isLargeText = fontSize >= 18 || (fontWeight >= 700 && fontSize >= 14);

            const luminance1 = this.getLuminance(bgColor);
            const luminance2 = this.getLuminance(textColor);
            const ratio = this.getContrastRatio(luminance1, luminance2);

            const wcagAA = isLargeText ? 3 : 4.5;
            const wcagAAA = isLargeText ? 4.5 : 7;

            const pass = ratio >= wcagAA;
            const level = ratio >= wcagAAA ? 'AAA' : ratio >= wcagAA ? 'AA' : 'Fail';

            return {
                element: element.tagName,
                text: element.textContent.substring(0, 50),
                ratio: parseFloat(ratio.toFixed(2)),
                pass,
                level,
                isLargeText,
                required: wcagAA,
                bgColor: this.rgbToHex(bgColor),
                textColor: this.rgbToHex(textColor)
            };
        } catch (error) {
            return null;
        }
    }

    /**
     * Parse color string to RGB object
     * @param {string} colorString - CSS color value
     * @returns {Object|null} RGB object or null
     */
    parseColor(colorString) {
        if (!colorString || colorString === 'transparent' || colorString === 'rgba(0, 0, 0, 0)') {
            return null;
        }

        const rgbMatch = colorString.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (rgbMatch) {
            return {
                r: parseInt(rgbMatch[1], 10),
                g: parseInt(rgbMatch[2], 10),
                b: parseInt(rgbMatch[3], 10)
            };
        }

        return null;
    }

    /**
     * Get relative luminance of a color
     * https://www.w3.org/TR/WCAG20/#relativeluminancedef
     * @param {Object} color - RGB color object
     * @returns {number} Luminance value
     */
    getLuminance(color) {
        const { r, g, b } = color;

        // Convert to sRGB
        const sRGB = (c) => {
            c = c / 255;
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        };

        const lR = sRGB(r);
        const lG = sRGB(g);
        const lB = sRGB(b);

        // Calculate relative luminance
        return 0.2126 * lR + 0.7152 * lG + 0.0722 * lB;
    }

    /**
     * Calculate contrast ratio between two luminance values
     * https://www.w3.org/TR/WCAG20/#contrast-ratiodef
     * @param {number} l1 - Luminance 1
     * @param {number} l2 - Luminance 2
     * @returns {number} Contrast ratio
     */
    getContrastRatio(l1, l2) {
        const lMax = Math.max(l1, l2);
        const lMin = Math.min(l1, l2);
        return (lMax + 0.05) / (lMin + 0.05);
    }

    /**
     * Convert RGB to hex color
     * @param {Object} color - RGB object
     * @returns {string} Hex color string
     */
    rgbToHex(color) {
        const toHex = (n) => {
            const hex = n.toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        };
        return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`.toUpperCase();
    }

    /**
     * Format results for display
     * @returns {Object} Formatted display results
     */
    getFormattedResults() {
        const status = this.results.failCount === 0 ? 'pass' : 'fail';
        const summary = `Checked ${this.results.passCount + this.results.failCount} elements`;
        const detail = this.results.failCount > 0 
            ? `${this.results.failCount} elements fail contrast requirements`
            : 'All elements meet WCAG AA standards';

        return {
            status,
            summary,
            detail,
            score: this.results.score,
            level: this.results.wcagLevel,
            issues: this.results.issues.slice(0, 10) // Top 10 issues
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ContrastChecker;
}
