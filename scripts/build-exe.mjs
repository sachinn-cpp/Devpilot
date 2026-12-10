import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import * as esbuild from 'esbuild';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const BUNDLE_PATH = path.join(DIST_DIR, 'devpilot.cjs');
const SEA_CONFIG_PATH = path.join(DIST_DIR, 'sea-config.json');
const SEA_BLOB_PATH = path.join(DIST_DIR, 'sea-prep.blob');
const EXE_PATH = path.join(DIST_DIR, 'devpilot.exe');

/**
 * Plugin to make pdf-parse's dynamic require('./pdf.js/' + version + '/build/pdf.js')
 * and webpack require.ensure statically bundleable by esbuild.
 */
const pdfParseBundlePlugin = {
  name: 'pdf-parse-static-resolve',
  setup(build) {
    build.onLoad({ filter: /pdf-parse[\\/]lib[\\/]pdf-parse\.js$/ }, async (args) => {
      let src = await fs.promises.readFile(args.path, 'utf8');
      src = src.replace(
        'require(`./pdf.js/${options.version}/build/pdf.js`)',
        "require('./pdf.js/v1.10.100/build/pdf.js')"
      );
      return { contents: src, loader: 'js' };
    });

    build.onLoad({ filter: /pdf\.js[\\/]v1\.10\.100[\\/]build[\\/]pdf\.js$/ }, async (args) => {
      let src = await fs.promises.readFile(args.path, 'utf8');
      src = src.replace(
        'require.ensure([], function () {',
        '(function () {'
      ).replace(
        '      callback(worker.WorkerMessageHandler);\n    });',
        '      callback(worker.WorkerMessageHandler);\n    })();'
      );
      return { contents: src, loader: 'js' };
    });
  }
};

async function buildExe() {
  if (process.platform !== 'win32') {
    throw new Error('Windows executable packaging (devpilot.exe) must be run on Windows.');
  }

  fs.mkdirSync(DIST_DIR, { recursive: true });

  console.log('1/4 Bundling DevPilot into a single CommonJS artifact...');
  await esbuild.build({
    entryPoints: [path.join(ROOT, 'src', 'index.js')],
    outfile: BUNDLE_PATH,
    bundle: true,
    platform: 'node',
    target: 'node22',
    format: 'cjs',
    minify: false,
    external: ['node:sqlite'],
    plugins: [pdfParseBundlePlugin]
  });

  console.log('2/4 Generating Node Single Executable Application (SEA) blob...');
  const seaConfig = {
    main: BUNDLE_PATH,
    output: SEA_BLOB_PATH,
    disableExperimentalSEAWarning: true,
    useCodeCache: false
  };
  fs.writeFileSync(SEA_CONFIG_PATH, JSON.stringify(seaConfig, null, 2), 'utf8');
  execFileSync(process.execPath, ['--experimental-sea-config', SEA_CONFIG_PATH], {
    stdio: 'inherit'
  });

  console.log('3/4 Copying Node runtime to dist/devpilot.exe...');
  fs.copyFileSync(process.execPath, EXE_PATH);

  console.log('4/4 Injecting SEA blob via postject...');
  const postjectBin = path.join(ROOT, 'node_modules', '.bin', 'postject.cmd');
  execFileSync(
    'cmd.exe',
    [
      '/c',
      postjectBin,
      EXE_PATH,
      'NODE_SEA_BLOB',
      SEA_BLOB_PATH,
      '--sentinel-fuse',
      'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2'
    ],
    { stdio: 'inherit' }
  );

  console.log(`\nSuccessfully built Windows executable: ${EXE_PATH}`);
}

buildExe().catch((err) => {
  console.error('Build failed:', err);
  process.exit(1);
});
