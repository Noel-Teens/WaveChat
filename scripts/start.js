const { exec, spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

// Colors for console output
const colors = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  red: "\x1b[31m"
};

function log(message, color = "reset") {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logStep(step, message) {
  console.log(`${colors.cyan}[${step}/5]${colors.reset} ${colors.bright}${message}${colors.reset}`);
}

// Ensure directories exist
const serverDir = path.join(__dirname, "..", "server");
const clientDir = path.join(__dirname, "..", "client");
const electronDir = path.join(__dirname, "..", "electron");
const databaseDir = path.join(serverDir, "database");
const uploadsDir = path.join(serverDir, "uploads");

[databaseDir, uploadsDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

let serverProcess = null;
let electronProcess = null;

// Cleanup function
function cleanup() {
  log("\nShutting down processes...", "yellow");
  if (serverProcess) {
    serverProcess.kill();
  }
  if (electronProcess) {
    electronProcess.kill();
  }
  process.exit(0);
}

process.on("SIGINT", cleanup);
process.on("SIGTERM", cleanup);

async function startBackend() {
  logStep(1, "Starting backend server...");
  
  return new Promise((resolve, reject) => {
    serverProcess = spawn("npm", ["start"], {
      cwd: serverDir,
      stdio: "pipe",
      shell: true
    });

    let backendReady = false;

    serverProcess.stdout.on("data", (data) => {
      const output = data.toString();
      if (!backendReady && (output.includes("Server running") || output.includes("port 5000"))) {
        backendReady = true;
        log("✓ Backend server started on port 5000", "green");
        resolve();
      }
      process.stdout.write(`${colors.blue}[SERVER]${colors.reset} ${output}`);
    });

    serverProcess.stderr.on("data", (data) => {
      process.stderr.write(`${colors.red}[SERVER ERROR]${colors.reset} ${data.toString()}`);
    });

    serverProcess.on("error", (error) => {
      reject(error);
    });

    // Timeout fallback
    setTimeout(() => {
      if (!backendReady) {
        backendReady = true;
        log("✓ Backend server started (timeout fallback)", "green");
        resolve();
      }
    }, 5000);
  });
}

async function buildFrontend() {
  logStep(2, "Building frontend...");
  
  return new Promise((resolve, reject) => {
    const buildProcess = exec("npm run build", {
      cwd: clientDir
    });

    buildProcess.stdout.on("data", (data) => {
      process.stdout.write(`${colors.magenta}[BUILD]${colors.reset} ${data.toString()}`);
    });

    buildProcess.stderr.on("data", (data) => {
      process.stderr.write(`${colors.red}[BUILD ERROR]${colors.reset} ${data.toString()}`);
    });

    buildProcess.on("close", (code) => {
      if (code === 0) {
        log("✓ Frontend built successfully", "green");
        resolve();
      } else {
        reject(new Error(`Build failed with code ${code}`));
      }
    });
  });
}

async function startElectron() {
  logStep(3, "Launching Electron...");
  
  return new Promise((resolve, reject) => {
    // Set BUILD_MODE so Electron loads the production build
    const env = { ...process.env, BUILD_MODE: "true" };
    
    electronProcess = spawn("npx", ["electron", "electron/main.js"], {
      cwd: path.join(__dirname, ".."),
      stdio: "inherit",
      shell: true,
      env
    });

    electronProcess.on("error", (error) => {
      reject(error);
    });

    // Give Electron a moment to start
    setTimeout(() => {
      log("✓ Electron launched", "green");
      logStep(4, "Electron loading frontend build...");
      logStep(5, "WebSocket connecting to backend...");
      log("\n🚀 Application is running!", "bright");
      log("   Backend: http://localhost:5000", "cyan");
      resolve();
    }, 2000);
  });
}

// Main execution
async function main() {
  log("\n" + "=".repeat(50), "bright");
  log("WhatsApp Clone - Starting Application", "bright");
  log("=".repeat(50) + "\n", "bright");

  try {
    await startBackend();
    await buildFrontend();
    await startElectron();

    // Keep the script running
    process.stdin.resume();
  } catch (error) {
    log(`\n❌ Error: ${error.message}`, "red");
    cleanup();
  }
}

main();
