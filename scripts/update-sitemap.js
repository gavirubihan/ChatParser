import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const sitemapPath = path.resolve(repoRoot, 'public/sitemap.xml');

const ROUTE_FILES = {
  'https://chatparser.online/': 'src/pages/Landing.tsx',
  'https://chatparser.online/chat': 'src/pages/ChatViewer.tsx',
  'https://chatparser.online/pricing': 'src/pages/Pricing.tsx',
  'https://chatparser.online/about': 'src/pages/About.tsx',
  'https://chatparser.online/privacy': 'src/pages/Privacy.tsx',
  'https://chatparser.online/contact': 'src/pages/Contact.tsx',
  'https://chatparser.online/terms': 'src/pages/Terms.tsx',
  'https://chatparser.online/refunds': 'src/pages/Refunds.tsx',
  'https://chatparser.online/export-whatsapp-chat-to-pdf': 'src/pages/GuidePdfExport.tsx',
  'https://chatparser.online/how-to-export-whatsapp-chat': 'src/pages/GuideExportChat.tsx',
};

function getGitLastMod(relPath) {
  try {
    const raw = execFileSync('git', ['log', '-1', '--format=%cI', '--', relPath], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (!raw) return null;
    const ms = Date.parse(raw);
    if (Number.isNaN(ms)) return null;
    return new Date(ms).toISOString().split('.')[0] + 'Z';
  } catch {
    return null;
  }
}

try {
  if (!fs.existsSync(sitemapPath)) {
    console.error(`Sitemap not found at ${sitemapPath}`);
    process.exit(1);
  }

  const content = fs.readFileSync(sitemapPath, 'utf8');
  let updatedCount = 0;

  // Update <lastmod> only per URL using that page's actual last git commit date.
  const updatedContent = content.replace(
    /(<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>)(.*?)(<\/lastmod>)/g,
    (full, prefix, loc, prevMod, suffix) => {
      const sourceFile = ROUTE_FILES[loc];
      const gitMod = sourceFile ? getGitLastMod(sourceFile) : null;
      if (gitMod && gitMod !== prevMod) {
        updatedCount++;
        return `${prefix}${gitMod}${suffix}`;
      }
      return full;
    },
  );

  if (updatedCount > 0) {
    fs.writeFileSync(sitemapPath, updatedContent, 'utf8');
    console.log(`\x1b[32m✓\x1b[0m Updated ${updatedCount} sitemap <lastmod> entries from git history.`);
  } else {
    console.log('\x1b[32m✓\x1b[0m Sitemap <lastmod> entries already match git history.');
  }
} catch (error) {
  console.error('\x1b[31m✗\x1b[0m Failed to update sitemap:', error.message);
  process.exit(1);
}
