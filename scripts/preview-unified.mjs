// One local review URL for the current working tree. No regeneration, git operations or deployment.
import { createServer } from 'node:net';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build, preview } from 'vite';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const host = '127.0.0.1', port = 8210, outDir = '.dev/unified-dist';
const guard = createServer(s => s.end());
try {
  // Hold the port during preparation: a second launch must never overwrite a live/compiling preview.
  await new Promise((resolve, reject) => guard.once('error', reject).listen(port, host, resolve));
} catch (e) {
  console.error(e.code === 'EADDRINUSE'
    ? 'Port 8210 is already in use. Stop the current unified preview yourself before rebuilding; nothing changed.'
    : e.message);
  process.exit(1);
}
try {
  process.env.JAKSIM_INCLUDE_CANONICAL = '1';
  // Read-only gate; if stale, coordinate npm run compile:sites in the canonical checkout explicitly.
  execFileSync(process.execPath, ['scripts/compile-sites.mjs', '--check'], {stdio:'inherit'});
  await build({build:{outDir,emptyOutDir:true}});
} finally {
  await new Promise(resolve => guard.close(resolve));
}
const server = await preview({build:{outDir},preview:{host,port,strictPort:true}});
server.printUrls();
