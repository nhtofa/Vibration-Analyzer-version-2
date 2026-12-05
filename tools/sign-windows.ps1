[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Path,
    [Parameter(Mandatory)][ValidatePattern('^[0-9A-Fa-f]{40}$')][string]$Thumbprint,
    [Parameter(Mandatory)][uri]$TimestampServer
)

$ErrorActionPreference = 'Stop'
if ($TimestampServer.Scheme -ne 'https') {
    throw 'Specify the HTTPS RFC 3161 timestamp service supplied by your certificate authority.'
}
$exe = (Get-Item -LiteralPath $Path).FullName
$signTool = (Get-Command 'signtool.exe' -CommandType Application).Source
& $signTool sign /sha1 $Thumbprint /fd SHA256 /tr $TimestampServer.AbsoluteUri /td SHA256 $exe
if ($LASTEXITCODE -ne 0) { throw 'Windows signing failed.' }

& $signTool verify /pa /all /tw $exe
if ($LASTEXITCODE -ne 0) { throw 'Windows signature or timestamp verification failed.' }
$signature = Get-AuthenticodeSignature -LiteralPath $exe
if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Thumbprint -ne $Thumbprint) {
    throw 'The executable did not verify against the selected publisher certificate.'
}
Get-FileHash -Algorithm SHA256 -LiteralPath $exe
