"use strict"

const constants = require("../../config/constants")

module.exports = {
  id: constants.PROJECT_TYPES.VITE,
  weight: 75, // Higher than React (50); fires before React so Vite+React projects are classified as vite
  detect: (pkgMeta) => {
    if (!pkgMeta || !pkgMeta.payload) {
      return false
    }

    const { dependencies, devDependencies } = pkgMeta.payload

    // Vite is almost always a devDependency, but check both to be safe
    return !!(dependencies?.vite || devDependencies?.vite)
  },
}
