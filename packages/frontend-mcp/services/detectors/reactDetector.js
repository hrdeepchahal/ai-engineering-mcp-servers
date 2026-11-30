"use strict"

const constants = require("../../config/constants")

module.exports = {
  id: constants.PROJECT_TYPES.REACT,
  weight: 50,
  detect: (pkgMeta) => {
    // If there is no package metadata, it can't be React
    if (!pkgMeta || !pkgMeta.payload) {
      return false
    }

    const { dependencies, devDependencies } = pkgMeta.payload

    // Check if "react" is explicitly listed in dependencies or devDependencies
    const hasReact = !!(dependencies?.react || devDependencies?.react)

    return hasReact
  },
}
