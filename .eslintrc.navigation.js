/**
 * 🚫 NAVIGATION ENFORCEMENT RULES
 * ================================
 *
 * ESLint rules to ENFORCE the centralized navigation architecture.
 *
 * ⚠️ THESE RULES ARE NON-NEGOTIABLE
 *
 * Add to your .eslintrc.js:
 * ```
 * module.exports = {
 *   ...require('./.eslintrc.navigation.js'),
 *   // your other rules
 * };
 * ```
 *
 * Or merge the rules manually.
 */

module.exports = {
  rules: {
    // ========================================================================
    // FORBIDDEN PATTERNS - WILL CAUSE BUILD ERRORS
    // ========================================================================

    "no-restricted-syntax": [
      "error",

      // ❌ FORBIDDEN: window.location.href = ...
      {
        selector:
          "AssignmentExpression[left.object.object.name='window'][left.object.property.name='location'][left.property.name='href']",
        message:
          "🚫 FORBIDDEN: window.location.href is prohibited. Use navigate.to() from @/lib/navigation instead.",
      },

      // ❌ FORBIDDEN: window.location.reload()
      {
        selector:
          "CallExpression[callee.object.object.name='window'][callee.object.property.name='location'][callee.property.name='reload']",
        message:
          "🚫 FORBIDDEN: window.location.reload() is prohibited. Use navigate.refresh() from @/lib/navigation instead.",
      },

      // ❌ FORBIDDEN: window.location.replace()
      {
        selector:
          "CallExpression[callee.object.object.name='window'][callee.object.property.name='location'][callee.property.name='replace']",
        message:
          "🚫 FORBIDDEN: window.location.replace() is prohibited. Use navigate.replace() from @/lib/navigation instead.",
      },

      // ❌ FORBIDDEN: location.href = ... (without window)
      {
        selector:
          "AssignmentExpression[left.object.name='location'][left.property.name='href']",
        message:
          "🚫 FORBIDDEN: location.href is prohibited. Use navigate.to() from @/lib/navigation instead.",
      },

      // ❌ FORBIDDEN: location.reload() (without window)
      {
        selector:
          "CallExpression[callee.object.name='location'][callee.property.name='reload']",
        message:
          "🚫 FORBIDDEN: location.reload() is prohibited. Use navigate.refresh() from @/lib/navigation instead.",
      },
    ],

    "no-restricted-imports": [
      "error",
      {
        paths: [
          // ⚠️ WARNING: Direct router usage is discouraged
          {
            name: "next/router",
            message:
              "⚠️ Direct router import is discouraged. Use navigate from @/lib/navigation instead. If you must use router directly, add a comment explaining why.",
          },
        ],
      },
    ],

    "no-restricted-properties": [
      "error",

      // ❌ FORBIDDEN: window.location mutations
      {
        object: "window",
        property: "location",
        message:
          "🚫 FORBIDDEN: Direct window.location access is prohibited. Use navigate from @/lib/navigation.",
      },
    ],
  },

  overrides: [
    // Allow navigation internals to use restricted APIs
    {
      files: ["lib/navigation/**/*.js"],
      rules: {
        "no-restricted-syntax": "off",
        "no-restricted-imports": "off",
        "no-restricted-properties": "off",
      },
    },
    // Allow Electron main process
    {
      files: ["electron/**/*.js"],
      rules: {
        "no-restricted-properties": "off",
      },
    },
  ],
};
