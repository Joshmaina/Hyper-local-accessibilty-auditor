/**
 * Readability Checker Module
 * 
 * Analyzes text readability using multiple metrics:
 * - Flesch-Kincaid Grade Level
 * - Flesch Reading Ease
 * - Average sentence length
 * - Average word length
 */

class ReadabilityChecker {
    constructor() {
        this.results = {
            fleschKincaid: 0,
            fleschEase: 0,
            avgSentenceLength: 0,
            avgWordLength: 0,
            wordCount: 0,
            sentenceCount: 0,
            syllableCount: 0,
            readabilityLevel: '',
            issues: []
        };
    }

    /**
     * Analyze readability of text in a DOM document
     * @param {Document} doc - The parsed HTML document
     * @returns {Object} Readability analysis results
     */
    analyze(doc) {
        this.results = {
            fleschKincaid: 0,
            fleschEase: 0,
            avgSentenceLength: 0,
            avgWordLength: 0,
            wordCount: 0,
            sentenceCount: 0,
            syllableCount: 0,
            readabilityLevel: '',
            issues: [],
            score: 0
        };

        try {
            // Extract text content
            const text = this.extractText(doc);

            if (!text || text.length === 0) {
                this.results.issues.push('No readable text content found.');
                return this.results;
            }

            // Count words, sentences, and syllables
            this.results.wordCount = this.countWords(text);
            this.results.sentenceCount = this.countSentences(text);
            this.results.syllableCount = this.countSyllables(text);

            if (this.results.sentenceCount === 0 || this.results.wordCount === 0) {
                this.results.issues.push('Insufficient text content for analysis.');
                return this.results;
            }

            // Calculate metrics
            this.results.avgSentenceLength = this.results.wordCount / this.results.sentenceCount;
            this.results.avgWordLength = text.length / this.results.wordCount;

            // Flesch-Kincaid Grade Level
            this.results.fleschKincaid = this.calculateFleschKincaid(
                this.results.wordCount,
                this.results.sentenceCount,
                this.results.syllableCount
            );

            // Flesch Reading Ease
            this.results.fleschEase = this.calculateFleschEase(
                this.results.wordCount,
                this.results.sentenceCount,
                this.results.syllableCount
            );

            // Determine readability level
            this.results.readabilityLevel = this.getReadabilityLevel(this.results.fleschEase);

            // Calculate score (0-100, where 100 is most readable)
            this.results.score = Math.max(0, Math.min(100, this.results.fleschEase));

            // Check for issues
            this.checkIssues();

        } catch (error) {
            console.error('Readability check error:', error);
            this.results.errors = error.message;
        }

        return this.results;
    }

    /**
     * Extract readable text from document
     * @param {Document} doc - The parsed HTML document
     * @returns {string} Extracted text
     */
    extractText(doc) {
        // Remove script and style elements
        const clonedDoc = doc.cloneNode(true);
        const elementsToRemove = clonedDoc.querySelectorAll('script, style, noscript, meta, title');
        elementsToRemove.forEach(el => el.remove());

        // Get body text
        const text = clonedDoc.body?.innerText || clonedDoc.innerText || '';
        return text.trim();
    }

    /**
     * Count words in text
     * @param {string} text - Text to analyze
     * @returns {number} Word count
     */
    countWords(text) {
        const words = text
            .trim()
            .split(/\s+/)
            .filter(word => word.length > 0);
        return words.length;
    }

    /**
     * Count sentences in text
     * @param {string} text - Text to analyze
     * @returns {number} Sentence count
     */
    countSentences(text) {
        // Split on common sentence terminators
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
        return Math.max(1, sentences.length);
    }

    /**
     * Count syllables in text
     * Approximate syllable counting algorithm
     * @param {string} text - Text to analyze
     * @returns {number} Syllable count
     */
    countSyllables(text) {
        const words = text.toLowerCase().split(/\s+/);
        let syllableCount = 0;

        words.forEach(word => {
            syllableCount += this.countSyllablesInWord(word);
        });

        return Math.max(words.length, syllableCount); // At least one syllable per word
    }

    /**
     * Count syllables in a single word
     * @param {string} word - Word to analyze
     * @returns {number} Syllable count
     */
    countSyllablesInWord(word) {
        word = word
            .toLowerCase()
            .replace(/[^a-z]/g, '')
            .replace(/e$/, ''); // Remove trailing 'e'

        if (word.length <= 3) return 1;

        let syllables = 0;
        let vowelGroup = false;

        for (let i = 0; i < word.length; i++) {
            const char = word[i];
            const isVowel = /[aeiouy]/.test(char);

            if (isVowel && !vowelGroup) {
                syllables++;
                vowelGroup = true;
            } else if (!isVowel) {
                vowelGroup = false;
            }
        }

        // Adjust for silent e and other rules
        if (word.endsWith('le') && word.length > 2) {
            syllables++;
        }

        return Math.max(1, syllables);
    }

    /**
     * Calculate Flesch-Kincaid Grade Level
     * Grade = 0.39(W/S) + 11.8(Sy/W) - 15.59
     * W = words, S = sentences, Sy = syllables
     * @param {number} words - Word count
     * @param {number} sentences - Sentence count
     * @param {number} syllables - Syllable count
     * @returns {number} Grade level
     */
    calculateFleschKincaid(words, sentences, syllables) {
        if (sentences === 0 || words === 0) return 0;

        const grade = 0.39 * (words / sentences) + 11.8 * (syllables / words) - 15.59;
        return Math.max(0, Math.round(grade * 10) / 10);
    }

    /**
     * Calculate Flesch Reading Ease
     * Score = 206.835 - 1.015(W/S) - 84.6(Sy/W)
     * 90-100: Very Easy, 60-70: Standard, 0-30: Very Difficult
     * @param {number} words - Word count
     * @param {number} sentences - Sentence count
     * @param {number} syllables - Syllable count
     * @returns {number} Reading ease score (0-100)
     */
    calculateFleschEase(words, sentences, syllables) {
        if (sentences === 0 || words === 0) return 50;

        const score = 206.835 
            - 1.015 * (words / sentences)
            - 84.6 * (syllables / words);

        return Math.max(0, Math.min(100, Math.round(score)));
    }

    /**
     * Get readability level description
     * @param {number} fleschEase - Flesch Reading Ease score
     * @returns {string} Readability level
     */
    getReadabilityLevel(fleschEase) {
        if (fleschEase >= 90) return 'Very Easy (5th grade)';
        if (fleschEase >= 80) return 'Easy (6th grade)';
        if (fleschEase >= 70) return 'Fairly Easy (7th grade)';
        if (fleschEase >= 60) return 'Standard (8th-9th grade)';
        if (fleschEase >= 50) return 'Fairly Difficult (10th-12th grade)';
        if (fleschEase >= 30) return 'Difficult (College level)';
        return 'Very Difficult (College graduate)';
    }

    /**
     * Check for readability issues
     */
    checkIssues() {
        // Check for overly long sentences
        if (this.results.avgSentenceLength > 20) {
            this.results.issues.push(
                `Average sentence length is ${Math.round(this.results.avgSentenceLength)} words. ` +
                'Consider breaking into shorter sentences.'
            );
        }

        // Check for overly complex vocabulary
        if (this.results.fleschEase < 50) {
            this.results.issues.push(
                `Readability score is ${this.results.fleschEase}. ` +
                'Consider using simpler words and shorter sentences.'
            );
        }

        // Check for very long words
        if (this.results.avgWordLength > 5.5) {
            this.results.issues.push(
                `Average word length is ${this.results.avgWordLength.toFixed(2)} characters. ` +
                'Consider using shorter, simpler words.'
            );
        }

        // Check minimum content
        if (this.results.wordCount < 100) {
            this.results.issues.push(
                'Very little text content for analysis. ' +
                'Ensure sufficient body text for meaningful readability analysis.'
            );
        }
    }

    /**
     * Format results for display
     * @returns {Object} Formatted display results
     */
    getFormattedResults() {
        const status = this.results.fleschEase >= 60 ? 'pass' : 'warning';
        const summary = `Flesch Reading Ease: ${this.results.fleschEase}`;
        const detail = this.results.readabilityLevel;

        return {
            status,
            summary,
            detail,
            level: this.results.fleschKincaid,
            score: this.results.score,
            metrics: {
                ease: this.results.fleschEase,
                gradeLevel: this.results.fleschKincaid,
                avgSentenceLength: this.results.avgSentenceLength.toFixed(2),
                avgWordLength: this.results.avgWordLength.toFixed(2),
                wordCount: this.results.wordCount,
                sentenceCount: this.results.sentenceCount
            },
            issues: this.results.issues
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ReadabilityChecker;
}
