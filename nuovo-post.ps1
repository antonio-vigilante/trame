# nuovo-post.ps1
# Uso: .\nuovo-post.ps1                       (apre il calendario sulla data rilevata)
#      .\nuovo-post.ps1 -Data "2026-10-09 16:15"
#      .\nuovo-post.ps1 -Data "09/10/2026 16.15"
# Metti i media in inbox/ prima di lanciarlo. Tutte le immagini presenti
# finiscono nel post; per audio e video viene preso solo il piu' recente.
#
# Nota di testo facoltativa: un file .md o .txt in inbox/ viene usato come
# corpo del post. Nel suo frontmatter puo' avere "tags" (lista), "title"
# (se vuoto, il titolo resta "GG HH.MM") e "data" (stessi formati di -Data).
#
# Modalita' automatica (GitHub Actions, dal cellulare con Pages CMS):
#      pwsh ./nuovo-post.ps1 -Auto
# Niente finestre ne' editor; il post viene creato solo se in inbox/ c'e'
# una nota, cosi' i media caricati prima restano in attesa.

param(
    [string]$Data,
    [switch]$Auto
)

$root = $PSScriptRoot
$inboxDir = Join-Path $root "inbox"

if (-not (Test-Path $inboxDir)) {
    New-Item -ItemType Directory -Path $inboxDir | Out-Null
}

# Nota di testo (la meno recente, se ce n'e' piu' d'una)
$noteFile = Get-ChildItem $inboxDir -File |
    Where-Object { @(".md", ".txt") -contains $_.Extension.ToLower() } |
    Sort-Object LastWriteTime, Name |
    Select-Object -First 1

if ($Auto -and -not $noteFile) {
    Write-Host "Nessuna nota in inbox: nessun post creato."
    exit 0
}

$noteTags  = @()
$noteTitle = ""
$noteDate  = ""
$noteBody  = ""
if ($noteFile) {
    $quotes = [char[]]@('"', "'")
    $raw = [System.IO.File]::ReadAllText($noteFile.FullName)
    $raw = $raw.TrimStart([char]0xFEFF) -replace "`r`n", "`n"
    $front = ""
    if ($raw -match '(?s)^---\n(.*?)\n?---[ \t]*(?:\n(.*))?$') {
        $front    = $Matches[1]
        $noteBody = "$($Matches[2])"
    } else {
        $noteBody = $raw
    }
    $inTags = $false
    foreach ($line in ($front -split "`n")) {
        if ($line -match '^tags\s*:\s*(.*)$') {
            $rest = $Matches[1].Trim()
            $inTags = ($rest -eq "")
            foreach ($t in ($rest.Trim([char[]]@('[', ']')) -split ',')) {
                $t = $t.Trim().Trim($quotes).Trim()
                if ($t) { $noteTags += $t }
            }
            continue
        }
        if ($inTags -and $line -match '^\s*-\s*(.+)$') {
            $t = $Matches[1].Trim().Trim($quotes).Trim()
            if ($t) { $noteTags += $t }
            continue
        }
        $inTags = $false
        if ($line -match '^title\s*:\s*(.*)$') { $noteTitle = $Matches[1].Trim().Trim($quotes).Trim() }
        if ($line -match '^data\s*:\s*(.*)$')  { $noteDate  = $Matches[1].Trim().Trim($quotes).Trim() }
    }
    $noteBody = $noteBody.Trim()
}

$imageExt = @(".jpg", ".jpeg", ".png", ".webp")
$audioExt = @(".m4a", ".mp3", ".ogg", ".wav")
$videoExt = @(".mp4", ".mov", ".mkv", ".webm")

$audioFile = Get-ChildItem $inboxDir |
    Where-Object { $audioExt -contains $_.Extension.ToLower() } |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1

$videoFile = Get-ChildItem $inboxDir |
    Where-Object { $videoExt -contains $_.Extension.ToLower() } |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1

# Estrai timestamp dal nome file (anche con prefissi come IMG_ o VID_). Supporta sia il formato Android grezzo
# (YYYYMMDD_HHmm o YYYYMMDD_HHmmSS) sia il formato con trattini usato per
# rinominare i media (YYYY-MM-DD_HHmm o YYYY-MM-DD_HHmmSS).
function Get-TsFromName($file) {
    if (-not $file) { return $null }
    # Rimuove caratteri invisibili di formattazione (es. U+200E/U+200F, marcatori
    # di direzione che finiscono nei nomi copiati da telefono/WhatsApp).
    $name = $file.BaseName -replace '\p{Cf}', ''

    if ($name -match "^(?:[A-Za-z]+[_-])?(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})?(?:[_-]\D.*)?$") {
        $sec = if ($Matches[6]) { [int]$Matches[6] } else { 0 }
        try {
            return [DateTime]::new([int]$Matches[1], [int]$Matches[2], [int]$Matches[3],
                                   [int]$Matches[4], [int]$Matches[5], $sec)
        } catch {}
    }

    if ($name -match "^(?:[A-Za-z]+[_-])?(\d{4})-(\d{2})-(\d{2})_(\d{2})(\d{2})(\d{2})?(?:[_-]\D.*)?$") {
        $sec = if ($Matches[6]) { [int]$Matches[6] } else { 0 }
        try {
            return [DateTime]::new([int]$Matches[1], [int]$Matches[2], [int]$Matches[3],
                                   [int]$Matches[4], [int]$Matches[5], $sec)
        } catch {}
    }

    return $null
}

# Tutte le immagini in inbox, in ordine cronologico (data dal nome se
# presente, altrimenti data di modifica). La prima determina la data del post.
$imageFiles = @(Get-ChildItem $inboxDir |
    Where-Object { $imageExt -contains $_.Extension.ToLower() } |
    Sort-Object { $t = Get-TsFromName $_; if ($t) { $t } else { $_.LastWriteTime } }, Name)
$imageFile = $imageFiles | Select-Object -First 1

$ts = Get-TsFromName $imageFile
if (-not $ts) { $ts = Get-TsFromName $audioFile }
if (-not $ts) { $ts = Get-TsFromName $videoFile }

# Se il nome file non contiene una data riconoscibile, usa la data di
# modifica del file (più affidabile della data odierna, che riflette solo
# quando è stato lanciato lo script).
if (-not $ts) {
    $sourceFile = $imageFile
    if (-not $sourceFile) { $sourceFile = $audioFile }
    if (-not $sourceFile) { $sourceFile = $videoFile }
    if ($sourceFile) { $ts = $sourceFile.LastWriteTime }
}

if (-not $ts) { $ts = Get-Date }

# Interpreta una data scritta a mano. Accetta data+ora, solo data (mantiene
# l'ora rilevata) o solo ora (mantiene la data rilevata).
function ConvertFrom-UserDate($text, $default) {
    $text = $text.Trim()
    $culture = [System.Globalization.CultureInfo]::InvariantCulture
    $style   = [System.Globalization.DateTimeStyles]::None
    $parsed  = [DateTime]::MinValue

    # Spazi multipli ridotti a uno; separatori della data indifferenti (- / .).
    $text = $text -replace '\s+', ' '
    $dateFormats = @("yyyy-M-d", "yyyy/M/d", "yyyy.M.d", "d/M/yyyy", "d-M-yyyy", "d.M.yyyy")
    $timeFormats = @("H:mm", "H.mm")
    $fullFormats = @("yyyy-MM-dd_HHmm")
    foreach ($d in $dateFormats) {
        foreach ($t in $timeFormats) { $fullFormats += "$d $t" }
    }

    if ([DateTime]::TryParseExact($text, [string[]]$fullFormats, $culture, $style, [ref]$parsed)) {
        return $parsed
    }
    if ([DateTime]::TryParseExact($text, [string[]]$dateFormats, $culture, $style, [ref]$parsed)) {
        return $parsed.Date + $default.TimeOfDay
    }
    if ([DateTime]::TryParseExact($text, [string[]]$timeFormats, $culture, $style, [ref]$parsed)) {
        return $default.Date + $parsed.TimeOfDay
    }
    return $null
}

if (-not $Data -and $noteDate) { $Data = $noteDate }

if ($Auto -and -not $Data) {
    # Nessuna finestra: si usa la data rilevata dai media (o l'ora attuale).
    $ts = $ts.AddSeconds(-$ts.Second)
} elseif ($Data) {
    $chosen = ConvertFrom-UserDate $Data $ts
    if ($chosen) {
        $ts = $chosen
    } elseif ($Auto) {
        # Dal cellulare non si vede l'errore: meglio pubblicare con la data
        # rilevata dai media che lasciare tutto fermo nella inbox.
        Write-Warning "Data non valida: '$Data'. Uso la data rilevata: $ts"
        $ts = $ts.AddSeconds(-$ts.Second)
    } else {
        Write-Warning "Data non valida: '$Data'"
        exit 1
    }
} else {
    # Maschera grafica: calendario per il giorno, selettore per l'ora.
    # Parte dalla data rilevata dai media.
    Add-Type -AssemblyName System.Windows.Forms
    Add-Type -AssemblyName System.Drawing
    [System.Windows.Forms.Application]::EnableVisualStyles()

    $form = New-Object System.Windows.Forms.Form
    $form.Text            = "Data del post"
    $form.FormBorderStyle = "FixedDialog"
    $form.StartPosition   = "CenterScreen"
    $form.MaximizeBox     = $false
    $form.MinimizeBox     = $false
    $form.TopMost         = $true
    $form.AutoSize        = $true
    $form.AutoSizeMode    = "GrowAndShrink"
    $form.Padding         = New-Object System.Windows.Forms.Padding(12)

    $calendar = New-Object System.Windows.Forms.MonthCalendar
    $calendar.MaxSelectionCount = 1
    $calendar.SetDate($ts.Date)
    $calendar.Location = New-Object System.Drawing.Point(12, 12)
    $form.Controls.Add($calendar)

    $calBottom = $calendar.Location.Y + $calendar.Height + 12

    $timeLabel = New-Object System.Windows.Forms.Label
    $timeLabel.Text     = "Ora:"
    $timeLabel.AutoSize = $true
    $timeLabel.Location = New-Object System.Drawing.Point(12, ($calBottom + 4))
    $form.Controls.Add($timeLabel)

    $timePicker = New-Object System.Windows.Forms.DateTimePicker
    $timePicker.Format       = "Custom"
    $timePicker.CustomFormat = "HH:mm"
    $timePicker.ShowUpDown   = $true
    $timePicker.Width        = 70
    $timePicker.Value        = $ts
    $timePicker.Location     = New-Object System.Drawing.Point(60, $calBottom)
    $form.Controls.Add($timePicker)

    $btnTop = $calBottom + $timePicker.Height + 16

    $okButton = New-Object System.Windows.Forms.Button
    $okButton.Text         = "Crea post"
    $okButton.DialogResult = [System.Windows.Forms.DialogResult]::OK
    $okButton.Width        = 90
    $okButton.Location     = New-Object System.Drawing.Point(12, $btnTop)
    $form.Controls.Add($okButton)

    $cancelButton = New-Object System.Windows.Forms.Button
    $cancelButton.Text         = "Annulla"
    $cancelButton.DialogResult = [System.Windows.Forms.DialogResult]::Cancel
    $cancelButton.Width        = 90
    $cancelButton.Location     = New-Object System.Drawing.Point(110, $btnTop)
    $form.Controls.Add($cancelButton)

    $form.AcceptButton = $okButton
    $form.CancelButton = $cancelButton

    $result = $form.ShowDialog()
    if ($result -ne [System.Windows.Forms.DialogResult]::OK) {
        Write-Host "Annullato, nessun post creato."
        exit 0
    }

    $ts = $calendar.SelectionStart.Date + $timePicker.Value.TimeOfDay
    $ts = $ts.AddSeconds(-$ts.Second)
    $form.Dispose()
}

$year     = $ts.ToString("yyyy")
$month    = $ts.ToString("MM")
$monthDir = "$month-$year"
$day      = $ts.ToString("dd")
$hhmm     = $ts.ToString("HHmm")
$timeDot  = "$($ts.ToString("HH")).$($ts.ToString("mm"))"
$dateStr  = $ts.ToString("yyyy-MM-dd")

$postName = "$dateStr`_$hhmm.md"
$postDir  = Join-Path $root "content/$year/$monthDir"
$postPath = Join-Path $postDir $postName

New-Item -ItemType Directory -Force -Path $postDir | Out-Null

if (Test-Path $postPath) {
    Write-Warning "Il file esiste gia': $postPath"
    exit 1
}

# Nome sicuro per i link: via i caratteri invisibili; spazi, parentesi e altri
# simboli (che romperebbero il link Markdown) diventano trattini.
function Get-CleanName($file) {
    $base = $file.BaseName -replace '\p{Cf}', '' -replace '[^\p{L}\p{N}._-]+', '-'
    $base = $base.Trim('-')
    if (-not $base) { $base = "media" }
    return "$base$($file.Extension -replace '\p{Cf}', '')"
}

# Sposta immagini (tutte quelle in inbox, in ordine cronologico).
$imageLines = @()
foreach ($img in $imageFiles) {
    $cleanName = Get-CleanName $img
    $dest = Join-Path $root "content/images/$cleanName"
    if (Test-Path -LiteralPath $dest) {
        Write-Warning "Immagine gia' presente, sovrascritta: $cleanName"
    }
    Move-Item -LiteralPath $img.FullName $dest -Force
    $imageLines += "![]( /images/$cleanName)"
}
$imageLine = $imageLines -join "`n`n"

# Sposta video
$videoBlock = ""
if ($videoFile) {
    $cleanName = Get-CleanName $videoFile
    $dest = Join-Path $root "content/video/$cleanName"
    Move-Item -LiteralPath $videoFile.FullName $dest -Force
    $ext  = $videoFile.Extension.TrimStart('.').ToLower()
    $mime = switch ($ext) {
        "mp4"  { "video/mp4"  }
        "mov"  { "video/quicktime" }
        "mkv"  { "video/x-matroska" }
        "webm" { "video/webm" }
        default { "video/$ext" }
    }
    $videoBlock = @"
<video controls>
  <source src="/video/$cleanName" type="$mime"/>
  Il tuo browser non supporta il video HTML5.
</video>
"@
}

# Sposta audio
$audioBlock = ""
if ($audioFile) {
    # I .wav sono troppo grandi per Cloudflare Pages (limite 25 MiB per file):
    # convertili in .mp3 con ffmpeg prima di spostarli.
    if ($audioFile.Extension.ToLower() -eq ".wav") {
        if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
            Write-Error "ffmpeg non trovato: impossibile convertire $($audioFile.Name) in mp3."
            exit 1
        }
        $mp3Path = Join-Path $audioFile.DirectoryName "$($audioFile.BaseName).mp3"
        & ffmpeg -hide_banner -loglevel error -y -i $audioFile.FullName -codec:a libmp3lame -q:a 4 $mp3Path
        if ($LASTEXITCODE -ne 0) {
            Write-Error "Conversione di $($audioFile.Name) fallita."
            exit 1
        }
        Remove-Item $audioFile.FullName
        $audioFile = Get-Item $mp3Path
    }
    $cleanName = Get-CleanName $audioFile
    $dest = Join-Path $root "content/audio/$cleanName"
    Move-Item -LiteralPath $audioFile.FullName $dest -Force
    $ext  = $audioFile.Extension.TrimStart('.').ToLower()
    $mime = switch ($ext) {
        "mp3" { "audio/mpeg" }
        "m4a" { "audio/mp4"  }
        default { "audio/$ext" }
    }
    $audioBlock = @"
<audio controls>
  <source src="/audio/$cleanName" type="$mime"/>
  Il tuo browser non supporta l'audio HTML5.
</audio>
"@
}

# Costruisci il contenuto del post
$title = if ($noteTitle) { $noteTitle -replace '"', '\"' } else { "$day $timeDot" }
$tagsBlock = "tags:"
foreach ($t in $noteTags) { $tagsBlock += "`n - $t" }

$body = @"
---
title: "$title"
date: $dateStr
$tagsBlock
---

"@

if ($imageLine)  { $body += "$imageLine`n`n" }
if ($videoBlock) { $body += "$videoBlock`n" }
if ($audioBlock) { $body += "$audioBlock`n" }
if ($noteBody)   { $body += "$noteBody`n" }

[System.IO.File]::WriteAllText($postPath, $body, [System.Text.Encoding]::UTF8)

if ($noteFile) { Remove-Item -LiteralPath $noteFile.FullName }

Write-Host "Post creato: $postPath"

if ($Auto) { exit 0 }

# Apri in Kate (o editor di default se Kate non e' nel PATH)
$kate = Get-Command kate -ErrorAction SilentlyContinue
if ($kate) {
    kate $postPath
} else {
    Invoke-Item $postPath
}
