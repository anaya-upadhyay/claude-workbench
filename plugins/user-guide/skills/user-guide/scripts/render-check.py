#!/usr/bin/env python3
"""Render a .docx guide to PDF and contact sheets so its layout can be checked by eye.

    python render-check.py <guide.docx> [--update-toc] [--out <folder>] [--dpi 45]

- PDF conversion uses Microsoft Word on Windows (through PowerShell COM, read-only) and LibreOffice
  (soffice) elsewhere or when Word is not installed.
- --update-toc (Windows + Word only) opens the .docx in Word, refreshes the contents list and saves
  it, so the file opens without an "update fields" prompt.
- Contact sheets need PyMuPDF (pip install pymupdf): six pages per PNG, written next to the PDF.
"""
import argparse
import os
import shutil
import subprocess
import sys
import tempfile


def run_powershell(script: str) -> None:
    exe = shutil.which("pwsh") or shutil.which("powershell")
    if not exe:
        raise RuntimeError("PowerShell not found")
    subprocess.run([exe, "-NoProfile", "-NonInteractive", "-Command", script], check=True)


def ps_quote(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def word_available() -> bool:
    if os.name != "nt":
        return False
    try:
        import winreg  # noqa: F401
        key = r"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\WINWORD.EXE"
        winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, key)
        return True
    except OSError:
        return False


def update_toc_with_word(docx: str) -> None:
    run_powershell(
        "$w = New-Object -ComObject Word.Application; $w.Visible = $false; $w.DisplayAlerts = 0; "
        f"try {{ $d = $w.Documents.Open({ps_quote(docx)}); $d.TablesOfContents | ForEach-Object {{ $_.Update() }}; "
        "$d.Save(); $d.Close(0) } finally { $w.Quit() }"
    )


def pdf_with_word(docx: str, pdf: str) -> None:
    run_powershell(
        "$w = New-Object -ComObject Word.Application; $w.Visible = $false; $w.DisplayAlerts = 0; "
        f"try {{ $d = $w.Documents.Open({ps_quote(docx)}, $false, $true); "
        "$d.TablesOfContents | ForEach-Object { $_.Update() }; "
        f"$d.ExportAsFixedFormat({ps_quote(pdf)}, 17); $d.Close(0) }} finally {{ $w.Quit() }}"
    )


def pdf_with_libreoffice(docx: str, out_dir: str) -> str:
    soffice = shutil.which("soffice") or shutil.which("libreoffice")
    candidates = [
        r"C:\Program Files\LibreOffice\program\soffice.exe",
        r"C:\Program Files (x86)\LibreOffice\program\soffice.exe",
        "/Applications/LibreOffice.app/Contents/MacOS/soffice",
    ]
    soffice = soffice or next((c for c in candidates if os.path.exists(c)), None)
    if not soffice:
        raise RuntimeError("Neither Microsoft Word nor LibreOffice is available to render the document")
    subprocess.run([soffice, "--headless", "--convert-to", "pdf", "--outdir", out_dir, docx], check=True)
    return os.path.join(out_dir, os.path.splitext(os.path.basename(docx))[0] + ".pdf")


def contact_sheets(pdf: str, out_dir: str, dpi: int) -> list:
    try:
        import pymupdf
    except ImportError:
        try:
            import fitz as pymupdf  # older PyMuPDF
        except ImportError:
            print("PyMuPDF not installed (pip install pymupdf); skipping contact sheets.")
            return []
    source = pymupdf.open(pdf)
    rect = source[0].rect
    sheets = []
    for start in range(0, source.page_count, 6):
        sheet = pymupdf.open()
        page = sheet.new_page(width=rect.width * 3, height=rect.height * 2)
        for index in range(start, min(start + 6, source.page_count)):
            slot = index - start
            x, y = (slot % 3) * rect.width, (slot // 3) * rect.height
            page.show_pdf_page(pymupdf.Rect(x, y, x + rect.width, y + rect.height), source, index)
        name = os.path.join(out_dir, f"sheet-{start // 6 + 1}.png")
        page.get_pixmap(dpi=dpi).save(name)
        sheets.append(name)
    print(f"pages: {source.page_count}")
    return sheets


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("docx")
    parser.add_argument("--update-toc", action="store_true")
    parser.add_argument("--out", help="folder for the PDF and contact sheets (default: a temp folder)")
    parser.add_argument("--dpi", type=int, default=45)
    args = parser.parse_args()

    docx = os.path.abspath(args.docx)
    if not os.path.exists(docx):
        print(f"not found: {docx}")
        return 1
    out_dir = os.path.abspath(args.out) if args.out else tempfile.mkdtemp(prefix="guide-render-")
    os.makedirs(out_dir, exist_ok=True)

    has_word = word_available()
    if args.update_toc:
        if has_word:
            update_toc_with_word(docx)
            print("contents list updated and saved")
        else:
            print("--update-toc needs Microsoft Word on Windows; skipped")

    pdf = os.path.join(out_dir, os.path.splitext(os.path.basename(docx))[0] + ".pdf")
    if has_word:
        pdf_with_word(docx, pdf)
    else:
        pdf = pdf_with_libreoffice(docx, out_dir)
    print(f"pdf: {pdf}")

    for sheet in contact_sheets(pdf, out_dir, args.dpi):
        print(f"sheet: {sheet}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
