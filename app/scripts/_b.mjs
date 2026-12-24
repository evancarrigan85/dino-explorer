import { build } from 'rolldown'; await build({ input: process.argv[2], platform: 'node', logLevel: 'silent', output: { file: process.argv[2].replace('.ts','.cjs'), format: 'cjs' } });
