/**
 * Alt Text Checker Module
 * 
 * Analyzes images for missing or inadequate alt text.
 * Provides suggestions for improving alt text.
 */

class AltTextChecker {
    constructor() {
        this.results = {
            totalImages: 0,
            imagesWithAlt: 0,
            imagesWithoutAlt: 0,
            inadequateAlt: [],
            issues: []
        };
    }

    /**
     * Analyze alt text in a DOM document
     * @param {Document} doc - The parsed HTML document
     * @returns {Object} Alt text analysis results
     */
    analyze(doc) {
        this.results = {
            totalImages: 0,
            imagesWithAlt: 0,
            imagesWithoutAlt: 0,
            missingAlt: [],
            inadequateAlt: [],
            goodAlt: [],
            issues: [],
            score: 100
        };

        try {
            const images = doc.querySelectorAll('img');
            
            if (images.length === 0) {
                this.results.issues.push('No images found in document.');
                this.results.score = 100;
                return this.results;
            }

            this.results.totalImages = images.length;

            images.forEach((img, index) => {
                const analysis = this.checkImageAlt(img, index);
                
                if (analysis.hasAlt) {
                    this.results.imagesWithAlt++;
                    if (analysis.isAdequate) {
                        this.results.goodAlt.push(analysis);
                    } else {
                        this.results.inadequateAlt.push(analysis);
                    }
                } else {
                    this.results.imagesWithoutAlt++;
                    this.results.missingAlt.push(analysis);
                }
            });

            // Calculate score
            this.results.score = Math.round(
                (this.results.imagesWithAlt / this.results.totalImages) * 100
            );

            // Add summary issues
            if (this.results.imagesWithoutAlt > 0) {
                this.results.issues.push(
                    `${this.results.imagesWithoutAlt} image(s) missing alt text.`
                );
            }

            if (this.results.inadequateAlt.length > 0) {
                this.results.issues.push(
                    `${this.results.inadequateAlt.length} image(s) have inadequate alt text.`
                );
            }

        } catch (error) {
            console.error('Alt text check error:', error);
            this.results.errors = error.message;
        }

        return this.results;
    }

    /**
     * Analyze alt text for a single image
     * @param {Element} img - Image element
     * @param {number} index - Image index
     * @returns {Object} Analysis result
     */
    checkImageAlt(img, index) {
        const alt = img.getAttribute('alt');
        const src = img.getAttribute('src') || '';
        const title = img.getAttribute('title') || '';
        const ariaLabel = img.getAttribute('aria-label') || '';

        const hasAlt = alt !== null && alt.trim().length > 0;
        const altText = alt || '';

        // Determine adequacy of alt text
        const isAdequate = this.isAltTextAdequate(altText, src);

        // Get suggestions
        const suggestion = !hasAlt ? this.generateAltSuggestion(src, img) : '';

        return {
            index,
            src: src.substring(0, 50),
            alt: altText.substring(0, 50),
            hasAlt,
            isAdequate,
            length: altText.length,
            title,
            ariaLabel,
            suggestion,
            status: hasAlt 
                ? (isAdequate ? 'good' : 'inadequate')
                : 'missing'
        };
    }

    /**
     * Determine if alt text is adequate
     * @param {string} alt - Alt text
     * @param {string} src - Image source
     * @returns {boolean} Whether alt text is adequate
     */
    isAltTextAdequate(alt, src) {
        if (!alt || alt.trim().length === 0) {
            return false;
        }

        // Too short (less than 5 characters)
        if (alt.trim().length < 5) {
            return false;
        }

        // Just the filename (e.g., "image.jpg", "12345.png")
        if (this.looksLikeFilename(alt)) {
            return false;
        }

        // Just says "image", "picture", "photo"
        const trivialAlt = /^(image|picture|photo|image\.jpg|img|\.png|\.gif|\.webp)$/i;
        if (trivialAlt.test(alt.trim())) {
            return false;
        }

        // Good: proper descriptive text
        return true;
    }

    /**
     * Check if text looks like a filename
     * @param {string} text - Text to check
     * @returns {boolean}
     */
    looksLikeFilename(text) {
        const filenamePattern = /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i;
        const numberPattern = /^\d+$/;
        
        return filenamePattern.test(text) || numberPattern.test(text);
    }

    /**
     * Generate alt text suggestions based on image src
     * @param {string} src - Image source URL
     * @param {Element} img - Image element
     * @returns {string} Suggested alt text
     */
    generateAltSuggestion(src, img) {
        // Extract filename without extension
        let filename = src.split('/').pop() || '';
        filename = filename.split('?')[0]; // Remove query string
        filename = filename.replace(/\.\w+$/, ''); // Remove extension
        filename = filename.replace(/[-_]/g, ' '); // Replace hyphens/underscores with spaces
        filename = filename.replace(/\d+/g, '').trim(); // Remove numbers

        if (filename.length > 0) {
            return `Example: "${filename}" or describe the image content`;
        }

        return 'Describe what the image shows, its purpose, or important content it conveys';
    }

    /**
     * Check for decorative images
     * Some images might be purely decorative and can have empty alt text
     * @param {Element} img - Image element
     * @returns {boolean} Whether image appears decorative
     */
    isDecorativeImage(img) {
        const alt = img.getAttribute('alt') || '';
        const ariaHidden = img.getAttribute('aria-hidden');
        const role = img.getAttribute('role');

        // Empty alt with aria-hidden=true indicates decorative
        if (alt === '' && ariaHidden === 'true') {
            return true;
        }

        // Role=presentation indicates decorative
        if (role === 'presentation') {
            return true;
        }

        return false;
    }

    /**
     * Format results for display
     * @returns {Object} Formatted display results
     */
    getFormattedResults() {
        const status = this.results.imagesWithoutAlt === 0 ? 'pass' : 'fail';
        const summary = `${this.results.totalImages} image(s) analyzed`;
        const detail = this.results.imagesWithoutAlt > 0 
            ? `${this.results.imagesWithoutAlt} missing alt text`
            : 'All images have alt text';

        return {
            status,
            summary,
            detail,
            score: this.results.score,
            stats: {
                total: this.results.totalImages,
                withAlt: this.results.imagesWithAlt,
                withoutAlt: this.results.imagesWithoutAlt,
                inadequate: this.results.inadequateAlt.length
            },
            missingAltImages: this.results.missingAlt.slice(0, 10),
            inadequateAltImages: this.results.inadequateAlt.slice(0, 5),
            goodAltImages: this.results.goodAlt.slice(0, 5),
            issues: this.results.issues
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AltTextChecker;
}
