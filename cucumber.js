module.exports = {
  default: {
    requireModule: ["ts-node/register"],
    require: [
      "src/hooks/**/*.ts",
      "src/step-definitions/**/*.ts"
    ],
    paths: ["src/features/**/*.feature"],
    format: [
      "progress",
      "json:reports/cucumber-report.json"
    ],
    
  }
};
