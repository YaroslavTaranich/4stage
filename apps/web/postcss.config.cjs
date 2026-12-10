const path = require("node:path");

module.exports = {
  plugins: {
    "@csstools/postcss-global-data": {
      files: [path.resolve(__dirname, "../../packages/ui/breakpoints.css")],
    },
    "postcss-custom-media": {},
  },
};
