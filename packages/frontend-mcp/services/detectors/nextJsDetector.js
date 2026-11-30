"use strict"

const constants = require("../../config/constants")

module.exports = {
  id: constants.PROJECT_TYPES.NEXT,
  weight: 100, // Higher than React (50) so Next.js fires first
  detect: (pkgMeta) => {
    // If there is no package metadata, it can't be Next.js
    if (!pkgMeta || !pkgMeta.payload) {
      return false
    }

    const { dependencies, devDependencies } = pkgMeta.payload

    // Check if "next" is explicitly listed in dependencies or devDependencies
    const hasNext = !!(dependencies?.next || devDependencies?.next)

    return hasNext
  },
}
