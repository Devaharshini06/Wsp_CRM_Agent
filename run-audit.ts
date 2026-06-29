import { spawn } from 'child_process';
import fs from 'fs';

async function main() {
  const logFile = './audit-output.txt';
  fs.writeFileSync(logFile, ''); // clear log file
  
  function log(msg: string) {
    fs.appendFileSync(logFile, msg + '\n');
    process.stdout.write(msg + '\n');
  }

  log("Using active dev server on port 3000. Triggering audit POST /api/msg91/run-complete-audit...");

  try {
    const res = await fetch('http://localhost:3000/api/msg91/run-complete-audit', {
      method: 'POST'
    });
    log(`\nResponse Status Code: ${res.status}`);
    const body = await res.json();
    log("\nResponse Body JSON:");
    log(JSON.stringify(body, null, 2));
  } catch (err: any) {
    log(`\nFailed to request endpoint on port 3000: ${err.message}`);
  }

  log("\nAudit execution finished.");
}

main();
