/**
 * SearchNormalizationService
 * Responsibility: Normalize input strings for search operations
 * - Convert to lowercase
 * - Trim whitespace
 * - Collapse multiple spaces to single space
 */

class SearchNormalizationService {
  /**
   * Normalize a search string
   * @param {string} input - Raw input string
   * @returns {string} - Normalized string
   */
  static normalize(input) {
    if (!input || typeof input !== "string") {
      return "";
    }

    return input.toLowerCase().trim().replace(/\s+/g, " ");
  }

  /**
   * Normalize multiple strings
   * @param {string[]} inputs - Array of input strings
   * @returns {string[]} - Array of normalized strings
   */
  static normalizeMany(inputs) {
    if (!Array.isArray(inputs)) {
      return [];
    }

    return inputs
      .filter((input) => typeof input === "string")
      .map((input) => this.normalize(input));
  }
}

export default SearchNormalizationService;
