$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$nodePath = (Get-Command node.exe).Source
& $nodePath 'scripts/stitch-loop.mjs' '--send'
exit $LASTEXITCODE
