/**
 * API Module
 * 
 * Handles external API integrations for:
 * - Image alt-text suggestions using ML models
 * - Color contrast verification
 * - Accessibility data submissions
 */

class AccessibilityAPI {
    constructor(config = {}) {
        this.config = {
            cloudinaryUrl: config.cloudinaryUrl || '',
            apiKey: config.apiKey || '',
            baseUrl: config.baseUrl || '',
            timeout: config.timeout || 10000,
            ...config
        };

        this.cache = new Map();
    }

    /**
     * Get alt-text suggestion for an image using Cloudinary or alternative service
     * @param {string} imageUrl - URL of the image
     * @returns {Promise<string>} Suggested alt text
     */
    async getAltTextSuggestion(imageUrl) {
        try {
            // Check cache first
            if (this.cache.has(imageUrl)) {
                return this.cache.get(imageUrl);
            }

            // Try Cloudinary API if configured
            if (this.config.cloudinaryUrl) {
                const suggestion = await this.cloudinaryAltSuggestion(imageUrl);
                this.cache.set(imageUrl, suggestion);
                return suggestion;
            }

            // Fallback to basic image analysis
            const suggestion = await this.basicImageAnalysis(imageUrl);
            this.cache.set(imageUrl, suggestion);
            return suggestion;

        } catch (error) {
            console.error('Alt text suggestion error:', error);
            return null;
        }
    }

    /**
     * Use Cloudinary API for image analysis
     * @private
     * @param {string} imageUrl - Image URL
     * @returns {Promise<string>} Suggested description
     */
    async cloudinaryAltSuggestion(imageUrl) {
        if (!this.config.cloudinaryUrl || !this.config.apiKey) {
            throw new Error('Cloudinary API not configured');
        }

        try {
            const uploadSignature = this.generateUploadSignature();
            
            const response = await this.fetchWithTimeout(
                `${this.config.cloudinaryUrl}/image/upload`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        file: imageUrl,
                        upload_preset: 'accessibility_audit'
                    })
                }
            );

            const data = await response.json();
            
            // Extract AI-generated metadata
            if (data.info && data.info.detection && data.info.detection.aws_rek_tagging) {
                const tags = data.info.detection.aws_rek_tagging;
                return tags.map(t => t.name).join(', ');
            }

            return data.public_id || 'Image';

        } catch (error) {
            throw new Error(`Cloudinary API error: ${error.message}`);
        }
    }

    /**
     * Basic image analysis using pixel data
     * @private
     * @param {string} imageUrl - Image URL
     * @returns {Promise<string>} Suggested description
     */
    async basicImageAnalysis(imageUrl) {
        try {
            const img = new Image();
            img.crossOrigin = 'Anonymous';
            
            return new Promise((resolve, reject) => {
                img.onload = () => {
                    // Analyze image properties
                    const suggestion = this.analyzeImageProperties(img);
                    resolve(suggestion);
                };

                img.onerror = () => {
                    reject(new Error('Failed to load image'));
                };

                img.src = imageUrl;
            });

        } catch (error) {
            throw new Error(`Image analysis error: ${error.message}`);
        }
    }

    /**
     * Analyze basic image properties
     * @private
     * @param {HTMLImageElement} img - Image element
     * @returns {string} Analysis result
     */
    analyzeImageProperties(img) {
        const width = img.naturalWidth;
        const height = img.naturalHeight;
        const aspectRatio = width / height;

        // Analyze colors using canvas
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 50;
            canvas.height = 50;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, 50, 50);

            const imageData = ctx.getImageData(0, 0, 50, 50);
            const dominantColor = this.getDominantColor(imageData.data);

            let description = '';

            // Size analysis
            if (width > 800 && height > 600) {
                description = 'Large ';
            } else if (width > 300 && height > 300) {
                description = 'Medium ';
            } else {
                description = 'Small ';
            }

            // Aspect ratio analysis
            if (aspectRatio > 2) {
                description += 'landscape image';
            } else if (aspectRatio < 0.5) {
                description += 'portrait image';
            } else {
                description += 'square image';
            }

            // Color analysis
            description += ` with ${dominantColor.name} tones`;

            return description;

        } catch (error) {
            return 'Image';
        }
    }

    /**
     * Get dominant color from image data
     * @private
     * @param {Uint8ClampedArray} imageData - Image pixel data
     * @returns {Object} Dominant color info
     */
    getDominantColor(imageData) {
        let r = 0, g = 0, b = 0;

        for (let i = 0; i < imageData.length; i += 4) {
            r += imageData[i];
            g += imageData[i + 1];
            b += imageData[i + 2];
        }

        const pixelCount = imageData.length / 4;
        r = Math.round(r / pixelCount);
        g = Math.round(g / pixelCount);
        b = Math.round(b / pixelCount);

        // Determine color name
        let colorName = 'neutral';
        if (r > g && r > b) {
            colorName = 'red';
        } else if (g > r && g > b) {
            colorName = 'green';
        } else if (b > r && b > g) {
            colorName = 'blue';
        }

        return { r, g, b, name: colorName };
    }

    /**
     * Verify color contrast via API
     * @param {string} color1 - First color (hex)
     * @param {string} color2 - Second color (hex)
     * @returns {Promise<Object>} Contrast verification result
     */
    async verifyContrast(color1, color2) {
        try {
            const response = await this.fetchWithTimeout(
                `${this.config.baseUrl}/api/contrast`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ color1, color2 })
                }
            );

            return await response.json();

        } catch (error) {
            console.error('Contrast verification error:', error);
            return null;
        }
    }

    /**
     * Submit audit report
     * @param {Object} report - Audit report
     * @returns {Promise<Object>} Submission result
     */
    async submitReport(report) {
        try {
            const response = await this.fetchWithTimeout(
                `${this.config.baseUrl}/api/reports`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${this.config.apiKey}`
                    },
                    body: JSON.stringify(report)
                }
            );

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            return await response.json();

        } catch (error) {
            console.error('Report submission error:', error);
            throw new Error(`Failed to submit report: ${error.message}`);
        }
    }

    /**
     * Fetch with timeout
     * @private
     * @param {string} url - URL to fetch
     * @param {Object} options - Fetch options
     * @returns {Promise<Response>} Fetch response
     */
    fetchWithTimeout(url, options = {}) {
        const timeout = options.timeout || this.config.timeout;

        return Promise.race([
            fetch(url, options),
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Request timeout')), timeout)
            )
        ]);
    }

    /**
     * Generate upload signature for Cloudinary
     * @private
     * @returns {string} Upload signature
     */
    generateUploadSignature() {
        // This should be generated server-side in production
        // For client-side only, use unsigned uploads
        return '';
    }

    /**
     * Check API connectivity
     * @returns {Promise<boolean>} Whether API is reachable
     */
    async checkConnectivity() {
        if (!this.config.baseUrl) {
            return false;
        }

        try {
            const response = await this.fetchWithTimeout(
                `${this.config.baseUrl}/health`,
                { method: 'HEAD' }
            );
            return response.ok;
        } catch (error) {
            return false;
        }
    }

    /**
     * Clear cache
     */
    clearCache() {
        this.cache.clear();
    }

    /**
     * Get cache stats
     * @returns {Object} Cache statistics
     */
    getCacheStats() {
        return {
            size: this.cache.size,
            items: Array.from(this.cache.keys())
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AccessibilityAPI;
}
