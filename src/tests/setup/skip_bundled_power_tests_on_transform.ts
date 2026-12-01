// Bundled power tests run explicitly in src/tests/power_tests/bundled_power_tests.spec.ts.
// Avoid running them twice during Jest module imports.
process.env.SKIP_BUNDLED_POWER_TESTS_ON_TRANSFORM = "1"