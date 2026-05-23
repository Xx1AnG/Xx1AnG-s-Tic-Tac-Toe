$ErrorActionPreference = "Stop"

$nodeCommand = Get-Command node -ErrorAction SilentlyContinue
if ($nodeCommand) {
  & $nodeCommand.Source tests/engine.test.js
  exit $LASTEXITCODE
}

$programFilesNode = Join-Path $env:ProgramFiles "nodejs\node.exe"
if (Test-Path $programFilesNode) {
  & $programFilesNode tests/engine.test.js
  exit $LASTEXITCODE
}

throw "Node.js was not found. Install Node.js or add node.exe to PATH."
