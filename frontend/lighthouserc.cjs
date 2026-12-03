/**
 * Lighthouse CI against a deployed preview (BASE_URL), mobile settings.
 * Targets from docs/standards.md: accessibility 100, the rest at least 90.
 * The preview host is deliberately `noindex` (ADR 0002), so the crawlability audit is skipped there.
 */
const base = process.env.BASE_URL ?? 'http://localhost:4399'
const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
const paths = ['/', '/behandlinger', '/behandlinger/osteopati', '/priser', '/om-oss', '/kurs', '/kontakt-oss']

module.exports = {
  ci: {
    collect: {
      url: paths.map((path) => new URL(path, base).href),
      numberOfRuns: 3,
      settings: {
        locale: 'nb',
        ...(bypass ? {extraHeaders: JSON.stringify({'x-vercel-protection-bypass': bypass})} : {}),
      },
    },
    assert: {
      assertions: {
        'categories:performance': ['error', {minScore: 0.9, aggregationMethod: 'median-run'}],
        'categories:accessibility': ['error', {minScore: 1}],
        'categories:best-practices': ['error', {minScore: 0.9}],
        'categories:seo': ['error', {minScore: 0.9}],
        'is-crawlable': 'off',
        'largest-contentful-paint': ['warn', {maxNumericValue: 2000, aggregationMethod: 'median-run'}],
        'cumulative-layout-shift': ['error', {maxNumericValue: 0.05, aggregationMethod: 'median-run'}],
      },
    },
    upload: {target: 'filesystem', outputDir: '.lighthouseci'},
  },
}
