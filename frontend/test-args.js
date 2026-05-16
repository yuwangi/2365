const args = [
  ...process.argv
];
const cleanArgs = args.filter(a => !a.startsWith('--') && !a.endsWith('electron') && !a.endsWith('dist-electron/main.js') && !a.endsWith('dev-runner.js'));
console.log("process.argv", process.argv);
console.log("cleanArgs", cleanArgs);
