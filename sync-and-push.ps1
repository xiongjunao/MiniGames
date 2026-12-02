param(
  [string]$Message = "更新小游戏最新进度"
)

$ErrorActionPreference = "Stop"

Write-Host "1/3 正在从桌面同步【聚缘小灶】最新文件..." -ForegroundColor Cyan
robocopy "C:\Users\XD\Desktop\juyuan-galley-demo" "$PSScriptRoot\juyuan-galley-demo" /MIR /XD node_modules dist .git .github /NFL /NDL /NJH /NJS | Out-Null

Write-Host "2/3 正在从桌面同步【坐标术式】最新文件..." -ForegroundColor Cyan
robocopy "C:\Users\XD\Desktop\Coordinate-Lab" "$PSScriptRoot\Coordinate-Lab" /MIR /XD node_modules dist .git .github /NFL /NDL /NJH /NJS | Out-Null

Write-Host "3/3 正在提交并推送到 GitHub..." -ForegroundColor Green
Set-Location $PSScriptRoot
git add .
$status = git status --porcelain
if (-not $status) {
  Write-Host "没有检测到新改动，无需推送。" -ForegroundColor Yellow
  exit 0
}
git commit -m $Message
git push

Write-Host "推送完成！约 30 秒后老师刷新网页即可看到最新版：" -ForegroundColor Green
Write-Host "  总入口:   https://xiongjunao.github.io/MiniGames/"
Write-Host "  聚缘小灶: https://xiongjunao.github.io/MiniGames/juyuan-galley-demo/"
Write-Host "  坐标术式: https://xiongjunao.github.io/MiniGames/Coordinate-Lab/"
